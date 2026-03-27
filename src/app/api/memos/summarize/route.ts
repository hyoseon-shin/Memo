import { GoogleGenAI } from '@google/genai'
import { NextRequest, NextResponse } from 'next/server'

const MODEL_NAME = 'gemini-2.5-flash-lite'

interface SummarizeRequestBody {
  title?: string
  content?: string
}

const getApiKey = () => {
  return process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY
}

export async function POST(request: NextRequest) {
  try {
    const { title = '', content = '' } =
      (await request.json()) as SummarizeRequestBody

    const apiKey = getApiKey()

    if (!apiKey) {
      return NextResponse.json(
        { error: 'Gemini API 키가 설정되지 않았습니다.' },
        { status: 500 }
      )
    }

    const trimmedTitle = title.trim()
    const trimmedContent = content.trim()

    if (!trimmedTitle && !trimmedContent) {
      return NextResponse.json(
        { error: '요약할 메모 내용이 없습니다.' },
        { status: 400 }
      )
    }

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
      model: MODEL_NAME,
      contents: prompt,
    })

    const summary = response.text?.trim()

    if (!summary) {
      return NextResponse.json(
        { error: '요약 결과를 생성하지 못했습니다.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ summary })
  } catch (error) {
    console.error('Failed to summarize memo:', error)

    return NextResponse.json(
      { error: '메모 요약 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
