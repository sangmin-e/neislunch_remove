import { getMondayToFriday } from '../utils/date.js'

const NEIS_BASE_URL = 'https://open.neis.go.kr/hub'
const API_KEY = '3aeace82f952472ab2151a44cf0e736b'

function buildUrl(serviceName, params) {
  const searchParams = new URLSearchParams({
    KEY: API_KEY,
    TYPE: 'json',
    pIndex: '1',
    pSize: '100',
    ...params,
  })

  return `${NEIS_BASE_URL}/${serviceName}?${searchParams.toString()}`
}

async function requestService(serviceName, params) {
  const url = buildUrl(serviceName, params)
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`NEIS API 호출 실패 (${response.status})`)
  }

  return response.json()
}

function parseServiceRows(payload, serviceName) {
  const globalResultCode = payload?.RESULT?.CODE
  if (globalResultCode && !['INFO-000', 'INFO-200'].includes(globalResultCode)) {
    throw new Error(payload?.RESULT?.MESSAGE ?? 'NEIS API 오류가 발생했습니다.')
  }

  if (globalResultCode === 'INFO-200') {
    return []
  }

  const service = payload?.[serviceName]

  if (!Array.isArray(service)) {
    throw new Error('NEIS 응답 구조를 확인할 수 없습니다.')
  }

  const head = service[0]?.head
  if (Array.isArray(head)) {
    const resultContainer = head.find((item) => item.RESULT)
    const resultCode = resultContainer?.RESULT?.CODE

    if (resultCode && !['INFO-000', 'INFO-200'].includes(resultCode)) {
      throw new Error(resultContainer.RESULT.MESSAGE ?? 'NEIS API 오류가 발생했습니다.')
    }

    if (resultCode === 'INFO-200') {
      return []
    }
  }

  return Array.isArray(service[1]?.row) ? service[1].row : []
}

function splitMenus(dishText = '') {
  return dishText
    .replace(/<br\s*\/?>/gi, '\n')
    .split('\n')
    .map((menu) => menu.replace(/<[^>]+>/g, '').trim())
    .filter(Boolean)
}

export async function searchSchools(atptOfcdcScCode, schoolName) {
  const officeCode = atptOfcdcScCode?.trim()
  const keyword = schoolName?.trim()

  if (!officeCode) {
    throw new Error('시도교육청을 먼저 선택해 주세요.')
  }

  if (!keyword) {
    throw new Error('학교명을 입력해 주세요.')
  }

  const payload = await requestService('schoolInfo', {
    ATPT_OFCDC_SC_CODE: officeCode,
    SCHUL_NM: keyword,
  })

  const rows = parseServiceRows(payload, 'schoolInfo')

  return rows.map((row) => ({
    code: row.SD_SCHUL_CODE,
    name: row.SCHUL_NM,
    officeCode: row.ATPT_OFCDC_SC_CODE,
    region: row.LCTN_SC_NM,
    type: row.SCHUL_KND_SC_NM,
  }))
}

export async function getWeeklyMealInfo(atptOfcdcScCode, schoolCode, baseDate) {
  const officeCode = atptOfcdcScCode?.trim()
  const sdSchoolCode = schoolCode?.trim()

  if (!officeCode) {
    throw new Error('시도교육청 코드가 필요합니다.')
  }

  if (!sdSchoolCode) {
    throw new Error('학교 행정표준코드가 필요합니다.')
  }

  const week = getMondayToFriday(baseDate)

  const weeklyMeals = await Promise.all(
    week.map(async (day) => {
      const payload = await requestService('mealServiceDietInfo', {
        ATPT_OFCDC_SC_CODE: officeCode,
        SD_SCHUL_CODE: sdSchoolCode,
        MLSV_YMD: day.ymd,
        MMEAL_SC_CODE: '2',
      })

      const rows = parseServiceRows(payload, 'mealServiceDietInfo')
      const menus = rows.flatMap((row) => splitMenus(row.DDISH_NM))

      return {
        date: day.date,
        ymd: day.ymd,
        weekday: day.weekday,
        menus,
        rows,
      }
    }),
  )

  return weeklyMeals
}
