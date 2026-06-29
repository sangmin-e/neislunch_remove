import { getWeeklyMealInfo, searchSchools } from '../src/api/neis.js'
import { getYmdForInput } from '../src/utils/date.js'

async function runVerification() {
  const officeCode = 'B10'
  const schoolName = '오금중학교'

  const schools = await searchSchools(officeCode, schoolName)
  const hasExpectedSchool = schools.some(
    (school) => school.code === '7130197' && school.name === '오금중학교',
  )

  if (!hasExpectedSchool) {
    throw new Error('searchSchools 검증 실패: 7130197 오금중학교를 찾지 못했습니다.')
  }

  const baseDate = getYmdForInput(new Date())
  const meals = await getWeeklyMealInfo(officeCode, '7130197', baseDate)

  if (!Array.isArray(meals)) {
    throw new Error('getWeeklyMealInfo 검증 실패: 배열이 반환되지 않았습니다.')
  }

  console.log('searchSchools 검증 통과:', {
    officeCode,
    targetSchool: { code: '7130197', name: '오금중학교' },
    matchCount: schools.filter((school) => school.name === '오금중학교').length,
  })

  console.log('getWeeklyMealInfo 검증 통과:', {
    baseDate,
    daysReturned: meals.length,
    daysWithMenu: meals.filter((day) => day.menus.length > 0).length,
    parseTarget: 'mealServiceDietInfo[1].row',
  })
}

runVerification().catch((error) => {
  console.error(error)
  process.exit(1)
})
