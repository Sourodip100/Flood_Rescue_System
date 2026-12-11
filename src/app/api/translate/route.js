import { NextResponse } from "next/server";
import { InferenceClient } from "@huggingface/inference";

const hf = new InferenceClient(process.env.HF_TOKEN);

export async function POST(request) {
    try {
        const { text, targetLanguage } = await request.json();

        if (!text || !targetLanguage) {
            return NextResponse.json(
                { error: "Text and target language are required" },
                { status: 400 }
            );
        }

        // Temporary language mapping
        const languageCodes = {
            hi: "hin_Deva",
            pa: "pan_Guru",
            bn: "ben_Beng",
        };

        const targetCode = languageCodes[targetLanguage];

        if (!targetCode) {
            return NextResponse.json(
                { error: "Unsupported target language" },
                { status: 400 }
            );
        }

        const result = await hf.translation({
            model: "ai4bharat/indictrans2-en-indic-dist-200M",
            inputs: text,
            parameters: {
                src_lang: "eng_Latn",
                tgt_lang: targetCode,
            },
        });

        return NextResponse.json({
            translatedText: result.translation_text,
        });

    } catch (error) {
        console.error("Translation error:", error);

        return NextResponse.json(
            { error: "Translation failed", details: error.message },
            { status: 500 }
        );
    }
}
