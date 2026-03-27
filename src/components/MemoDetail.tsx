'use client'

import { useEffect, useCallback, useState } from 'react'
import dynamic from 'next/dynamic'
import rehypeSanitize from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import { Memo, MEMO_CATEGORIES } from '@/types/memo'
import { summarizeMemo } from '@/app/actions/memos'

const MarkdownPreview = dynamic(
  () => import('@uiw/react-md-editor').then(mod => mod.default.Markdown),
  { ssr: false }
)

const remarkPlugins = [remarkGfm]
const rehypePlugins = [rehypeSanitize]

interface MemoDetailProps {
  memo: Memo | null
  onClose: () => void
  onEdit: (memo: Memo) => void
  onDelete: (id: string) => void | Promise<void>
}

export default function MemoDetail({
  memo,
  onClose,
  onEdit,
  onDelete,
}: MemoDetailProps) {
  const [summary, setSummary] = useState('')
  const [summaryError, setSummaryError] = useState('')
  const [isSummarizing, setIsSummarizing] = useState(false)

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    },
    [onClose]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  useEffect(() => {
    setSummary('')
    setSummaryError('')
    setIsSummarizing(false)
  }, [memo?.id])

  const handleSummarize = useCallback(async () => {
    if (!memo) return

    setIsSummarizing(true)
    setSummaryError('')

    try {
      const result = await summarizeMemo(memo.title, memo.content)
      setSummary(result)
    } catch (error) {
      setSummary('')
      setSummaryError(
        error instanceof Error
          ? error.message
          : '메모 요약 요청에 실패했습니다.'
      )
    } finally {
      setIsSummarizing(false)
    }
  }, [memo])

  if (!memo) return null

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      personal: 'bg-blue-100 text-blue-800',
      work: 'bg-green-100 text-green-800',
      study: 'bg-purple-100 text-purple-800',
      idea: 'bg-yellow-100 text-yellow-800',
      other: 'bg-gray-100 text-gray-800',
    }
    return colors[category] || colors.other
  }

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  const handleDelete = () => {
    if (window.confirm('정말로 이 메모를 삭제하시겠습니까?')) {
      onDelete(memo.id)
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col">
        {/* 헤더 */}
        <div className="flex justify-between items-start p-6 border-b border-gray-200">
          <div className="flex-1 min-w-0 pr-4">
            <h2 className="text-xl font-bold text-gray-900 break-words">
              {memo.title}
            </h2>
            <div className="flex items-center gap-3 mt-2">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-medium ${getCategoryColor(memo.category)}`}
              >
                {MEMO_CATEGORIES[
                  memo.category as keyof typeof MEMO_CATEGORIES
                ] || memo.category}
              </span>
              <span className="text-xs text-gray-500">
                작성: {formatDate(memo.createdAt)}
              </span>
              {memo.createdAt !== memo.updatedAt && (
                <span className="text-xs text-gray-400">
                  · 수정: {formatDate(memo.updatedAt)}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="상세보기 닫기"
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto p-6">
          <section className="mb-6 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-blue-900">AI 요약</h3>
                <p className="mt-1 text-sm text-blue-800">
                  Gemini가 현재 메모의 핵심 내용을 짧게 정리해줍니다.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSummarize}
                disabled={isSummarizing}
                data-testid="memo-summarize-button"
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
              >
                {isSummarizing
                  ? '요약 중...'
                  : summary
                    ? '다시 요약하기'
                    : '요약하기'}
              </button>
            </div>

            {summaryError && (
              <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {summaryError}
              </p>
            )}

            {summary && (
              <div className="mt-3 rounded-lg border border-blue-200 bg-white px-4 py-3">
                <p className="text-sm leading-6 text-gray-700 whitespace-pre-wrap">
                  {summary}
                </p>
              </div>
            )}
          </section>

          <div
            data-color-mode="light"
            className="memo-markdown-preview wmde-markdown-var"
          >
            <MarkdownPreview
              source={memo.content}
              style={{ whiteSpace: 'pre-wrap', backgroundColor: 'transparent' }}
              remarkPlugins={remarkPlugins}
              rehypePlugins={rehypePlugins}
            />
          </div>

          {memo.tags.length > 0 && (
            <div className="flex gap-2 flex-wrap mt-6 pt-4 border-t border-gray-100">
              {memo.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-2.5 py-1 bg-gray-100 text-gray-600 text-xs rounded-md"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 하단 액션 버튼 */}
        <div className="flex gap-3 p-6 border-t border-gray-200">
          <button
            onClick={() => {
              onEdit(memo)
              onClose()
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors font-medium"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
            편집
          </button>
          <button
            onClick={handleDelete}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-red-300 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            삭제
          </button>
        </div>
      </div>
    </div>
  )
}
