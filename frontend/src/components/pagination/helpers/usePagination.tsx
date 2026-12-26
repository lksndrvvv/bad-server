import { AsyncThunk } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from '@store/hooks'
import { AppDispatch, RootState } from '@store/store'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { WebLarekAPI } from '../../../utils/weblarek-api'

type PaginationResponse = {
    pagination: { totalPages: number }
}

type ThunkConfig = {
    extra: WebLarekAPI
    state: RootState
    dispatch: AppDispatch
}

const usePagination = <T extends PaginationResponse, U>(
    asyncAction: AsyncThunk<T, Record<string, unknown>, ThunkConfig>,
    selector: (state: RootState) => U[],
    defaultLimit: number
) => {
    const dispatch = useDispatch()
    const data = useSelector(selector)
    const [searchParams, setSearchParams] = useSearchParams()
    const [totalPages, setTotalPages] = useState(1)

    const currentPage = Math.max(1, Number(searchParams.get('page')) || 1)
    const limit = Math.max(1, Number(searchParams.get('limit')) || defaultLimit)

    useEffect(() => {
        let active = true
        const params = Object.fromEntries(searchParams.entries())

        dispatch(asyncAction({ ...params, page: currentPage, limit }))
            .unwrap()
            .then((response) => {
                if (!active) return

                const pages = Math.max(1, response.pagination.totalPages)
                setTotalPages(pages)

                if (currentPage > pages) {
                    setSearchParams((previous) => {
                        const updated = new URLSearchParams(previous)
                        updated.set('page', String(pages))
                        return updated
                    })
                }
            })
            .catch(() => {
                if (active) setTotalPages(1)
            })

        return () => {
            active = false
        }
    }, [asyncAction, dispatch, currentPage, limit, searchParams, setSearchParams])

    const updateURL = (newParams: Record<string, number>) => {
        setSearchParams((previous) => {
            const updated = new URLSearchParams(previous)

            Object.entries(newParams).forEach(([key, value]) => {
                updated.set(key, String(value))
            })

            return updated
        })
    }

    return {
        data,
        totalPages,
        currentPage,
        limit,
        nextPage: () => {
            if (currentPage < totalPages) {
                updateURL({ page: currentPage + 1, limit })
            }
        },
        prevPage: () => {
            if (currentPage > 1) {
                updateURL({ page: currentPage - 1, limit })
            }
        },
        setPage: (page: number) => updateURL({
            page: Math.max(1, Math.min(page, totalPages)),
            limit,
        }),
        setLimit: (newLimit: number) => updateURL({ page: 1, limit: newLimit }),
    }
}

export default usePagination