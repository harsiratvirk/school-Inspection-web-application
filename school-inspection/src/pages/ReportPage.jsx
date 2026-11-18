import React from 'react'
import { Navigate, useLocation } from 'react-router'

// Keep old report links usable after moving the report into Review.
const ReportPage = () => {
    const { search, state } = useLocation()
    return <Navigate to={`/inspection/review${search}`} state={state} replace />
}
export default ReportPage
