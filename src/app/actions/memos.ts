'use server'

import { supabase } from '@/utils/supabase'
import { Memo, MemoFormData } from '@/types/memo'
import { MemoRow } from '@/types/database'

function toMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function getMemos(): Promise<Memo[]> {
  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as MemoRow[]).map(toMemo)
}

export async function getMemoById(id: string): Promise<Memo | null> {
  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    throw new Error(error.message)
  }
  return toMemo(data as MemoRow)
}

export async function createMemo(formData: MemoFormData): Promise<Memo> {
  const { data, error } = await supabase
    .from('memos')
    .insert({
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return toMemo(data as MemoRow)
}

export async function updateMemo(
  id: string,
  formData: MemoFormData
): Promise<Memo> {
  const { data, error } = await supabase
    .from('memos')
    .update({
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return toMemo(data as MemoRow)
}

export async function deleteMemo(id: string): Promise<void> {
  const { error } = await supabase.from('memos').delete().eq('id', id)

  if (error) throw new Error(error.message)
}

export async function summarizeMemo(
  title: string,
  content: string
): Promise<string> {
  const { GoogleGenAI } = await import('@google/genai')

  const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY
  if (!apiKey) throw new Error('Gemini API 키가 설정되지 않았습니다.')

  const trimmedTitle = title.trim()
  const trimmedContent = content.trim()
  if (!trimmedTitle && !trimmedContent)
    throw new Error('요약할 메모 내용이 없습니다.')

  const ai = new GoogleGenAI({ apiKey })
  const prompt = [
    '다음 메모를 한국어로 간결하게 요약해 주세요.',
    '출력 규칙:',
    '- 2~3문장으로 작성',
    '- 핵심 내용과 필요한 할 일을 우선 정리',
    '- 불필요한 인사말이나 머리말은 제외',
    '',
    `[제목] ${trimmedTitle || '제목 없음'}`,
    '[본문]',
    trimmedContent || '본문 없음',
  ].join('\n')

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-lite',
    contents: prompt,
  })

  const summary = response.text?.trim()
  if (!summary) throw new Error('요약 결과를 생성하지 못했습니다.')

  return summary
}
