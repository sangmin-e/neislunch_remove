import { useMemo, useState } from 'react'
import { searchSchools, getWeeklyMealInfo } from './api/neis'
import { EDUCATION_OFFICES } from './data/offices'
import { getYmdForInput } from './utils/date'
import './App.css'

function App() {
  const [officeCode, setOfficeCode] = useState('B10')
  const [schoolKeyword, setSchoolKeyword] = useState('오금중학교')
  const [schoolResults, setSchoolResults] = useState([])
  const [selectedSchool, setSelectedSchool] = useState(null)
  const [baseDate, setBaseDate] = useState(getYmdForInput(new Date()))
  const [weeklyMeals, setWeeklyMeals] = useState([])
  const [searchMessage, setSearchMessage] = useState('')
  const [mealMessage, setMealMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [isFetchingMeals, setIsFetchingMeals] = useState(false)

  const selectedOfficeName = useMemo(
    () => EDUCATION_OFFICES.find((office) => office.code === officeCode)?.name ?? '',
    [officeCode],
  )

  const handleOfficeChange = (event) => {
    setOfficeCode(event.target.value)
    setSchoolResults([])
    setSelectedSchool(null)
    setWeeklyMeals([])
    setSearchMessage('')
    setMealMessage('')
    setErrorMessage('')
  }

  const handleSearchSchools = async () => {
    setErrorMessage('')
    setMealMessage('')

    if (!schoolKeyword.trim()) {
      setSearchMessage('학교명을 입력해 주세요.')
      setSchoolResults([])
      setSelectedSchool(null)
      return
    }

    try {
      setIsSearching(true)
      const schools = await searchSchools(officeCode, schoolKeyword)
      setSchoolResults(schools)

      if (schools.length === 0) {
        setSelectedSchool(null)
        setSearchMessage('검색 결과가 없습니다. 학교명 또는 교육청을 확인해 주세요.')
        return
      }

      const keyword = schoolKeyword.trim()
      const exactSchool = schools.find((school) => school.name === keyword)
      if (exactSchool) {
        setSelectedSchool(exactSchool)
        setSearchMessage(`학교가 선택되었습니다: ${exactSchool.name} (${exactSchool.code})`)
      } else {
        setSelectedSchool(null)
        setSearchMessage('학교 목록에서 원하는 학교를 선택해 주세요.')
      }
    } catch (error) {
      setSchoolResults([])
      setSelectedSchool(null)
      setSearchMessage('')
      setErrorMessage(`학교 검색 실패: ${error.message}`)
    } finally {
      setIsSearching(false)
    }
  }

  const handleSelectSchool = (school) => {
    setSelectedSchool(school)
    setSearchMessage(`학교가 선택되었습니다: ${school.name} (${school.code})`)
    setMealMessage('')
    setErrorMessage('')
  }

  const handleFetchMeals = async () => {
    setMealMessage('')
    setErrorMessage('')

    if (!selectedSchool) {
      setMealMessage('학교를 먼저 검색하고 선택해 주세요.')
      return
    }

    try {
      setIsFetchingMeals(true)
      const meals = await getWeeklyMealInfo(officeCode, selectedSchool.code, baseDate)
      setWeeklyMeals(meals)

      const hasMealData = meals.some((day) => day.menus.length > 0)
      if (!hasMealData) {
        setMealMessage('선택한 주차의 중식 급식 정보가 없습니다.')
      } else {
        setMealMessage('월요일부터 금요일까지 급식 정보를 조회했습니다.')
      }
    } catch (error) {
      setWeeklyMeals([])
      setErrorMessage(`급식 조회 실패: ${error.message}`)
    } finally {
      setIsFetchingMeals(false)
    }
  }

  return (
    <main className="app">
      <section className="hero-panel">
        <p className="eyebrow">NEIS Open API</p>
        <h1>학교 주간 중식 조회</h1>
        <p className="intro">
          시도교육청과 학교를 선택하고 기준일을 고르면, 해당 주 월요일부터 금요일까지 중식 급식을
          확인할 수 있습니다.
        </p>
      </section>

      <section className="search-panel">
        <div className="field-grid">
          <label className="field">
            <span>시도교육청</span>
            <select value={officeCode} onChange={handleOfficeChange}>
              {EDUCATION_OFFICES.map((office) => (
                <option key={office.code} value={office.code}>
                  {office.name} ({office.code})
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>학교명 검색</span>
            <div className="row-actions">
              <input
                type="text"
                value={schoolKeyword}
                onChange={(event) => setSchoolKeyword(event.target.value)}
                placeholder="예: 오금중학교"
              />
              <button type="button" onClick={handleSearchSchools} disabled={isSearching}>
                {isSearching ? '검색 중...' : '학교 검색'}
              </button>
            </div>
          </label>

          <label className="field">
            <span>조회 기준일</span>
            <input
              type="date"
              value={baseDate}
              onChange={(event) => setBaseDate(event.target.value)}
            />
          </label>

          <div className="field submit-field">
            <span>급식 조회</span>
            <button type="button" onClick={handleFetchMeals} disabled={isFetchingMeals}>
              {isFetchingMeals ? '조회 중...' : '조회'}
            </button>
          </div>
        </div>

        {selectedSchool ? (
          <p className="selected-pill">
            선택된 학교: {selectedOfficeName} / {selectedSchool.name} ({selectedSchool.code})
          </p>
        ) : (
          <p className="selected-pill empty">선택된 학교가 없습니다.</p>
        )}

        {searchMessage ? <p className="status info">{searchMessage}</p> : null}
        {errorMessage ? <p className="status error">{errorMessage}</p> : null}

        <ul className="school-list" aria-label="학교 검색 결과">
          {schoolResults.map((school) => (
            <li key={`${school.code}-${school.name}`}>
              <button
                type="button"
                className={selectedSchool?.code === school.code ? 'active' : ''}
                onClick={() => handleSelectSchool(school)}
              >
                <strong>{school.name}</strong>
                <span>{school.code}</span>
                <span>
                  {school.region} / {school.type}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="meal-panel">
        <div className="meal-header">
          <h2>주간 중식</h2>
          <p>기준일이 포함된 주의 월~금</p>
        </div>
        {mealMessage ? <p className="status info">{mealMessage}</p> : null}

        <div className="meal-grid">
          {weeklyMeals.map((day) => (
            <article key={day.ymd} className="meal-card">
              <header>
                <h3>{day.date}</h3>
                <span>{day.weekday}요일</span>
              </header>
              {day.menus.length > 0 ? (
                <ul>
                  {day.menus.map((menu, index) => (
                    <li key={`${day.ymd}-${index}`}>{menu}</li>
                  ))}
                </ul>
              ) : (
                <p className="empty-text">중식 정보가 없습니다.</p>
              )}
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

export default App
