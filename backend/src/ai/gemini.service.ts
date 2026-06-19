import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class GeminiService implements OnModuleInit {
  private ai: GoogleGenerativeAI | null = null;
  private apiKey: string = '';

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    this.apiKey = this.configService.get<string>('GEMINI_API_KEY') || '';
    if (this.apiKey && this.apiKey !== 'YOUR_GEMINI_API_KEY_HERE') {
      try {
        this.ai = new GoogleGenerativeAI(this.apiKey);
        console.log('Gemini AI SDK initialized successfully.');
      } catch (error) {
        console.error('Failed to initialize Gemini AI SDK:', error);
      }
    } else {
      console.warn('GEMINI_API_KEY is not set. Gemini features will run in Mock Mode.');
    }
  }

  private isMockMode(): boolean {
    return !this.ai;
  }

  async generateEmbedding(text: string): Promise<number[]> {
    if (this.isMockMode() || !this.ai) {
      // Return a dummy 768-dimensional vector if no API key is provided
      const dummyVector = Array.from({ length: 768 }, (_, i) => Math.sin(i + text.length) * 0.1);
      return dummyVector;
    }

    try {
      const model = this.ai.getGenerativeModel({ model: 'text-embedding-004' });
      const result = await model.embedContent(text);
      if (result.embedding && result.embedding.values) {
        return result.embedding.values;
      }
      throw new Error('No embedding values returned from Gemini API');
    } catch (error) {
      console.error('Error generating Gemini embedding, falling back to dummy:', error);
      return Array.from({ length: 768 }, (_, i) => Math.sin(i + text.length) * 0.1);
    }
  }

  private async generateTextViaGemini(prompt: string, systemInstruction?: string): Promise<string> {
    if (!this.ai) {
      throw new Error('Gemini API is not initialized (missing GEMINI_API_KEY)');
    }
    const model = this.ai.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      systemInstruction,
    });
    const result = await model.generateContent(prompt);
    return result.response.text();
  }

  private async generateJsonViaGemini<T>(prompt: string, systemInstruction?: string): Promise<T> {
    if (!this.ai) {
      throw new Error('Gemini API is not initialized (missing GEMINI_API_KEY)');
    }
    const model = this.ai.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return JSON.parse(text) as T;
  }

  async generateText(prompt: string, systemInstruction?: string): Promise<string> {
    const provider = this.configService.get<string>('AI_PROVIDER') || 'gemini';
    const hasGemini = !!this.ai;
    const hasOpenRouter = !!this.configService.get<string>('OPENROUTER_API_KEY');

    if (provider === 'openrouter' && hasOpenRouter) {
      try {
        return await this.generateTextViaOpenRouter(prompt, systemInstruction);
      } catch (orError: any) {
        console.warn('OpenRouter generateText failed, trying Gemini fallback...', orError);
        if (hasGemini) {
          try {
            return await this.generateTextViaGemini(prompt, systemInstruction);
          } catch (geminiError: any) {
            console.error('Gemini fallback also failed:', geminiError);
            return `Error generating response: OpenRouter failed (${orError.message || orError}) and Gemini fallback failed (${geminiError.message || geminiError})`;
          }
        }
        return `Error generating response: OpenRouter failed (${orError.message || orError})`;
      }
    }

    // Default: Gemini primary
    if (hasGemini) {
      try {
        return await this.generateTextViaGemini(prompt, systemInstruction);
      } catch (geminiError: any) {
        console.warn('Gemini generateText failed, attempting OpenRouter fallback...', geminiError);
        if (hasOpenRouter) {
          try {
            return await this.generateTextViaOpenRouter(prompt, systemInstruction);
          } catch (orError: any) {
            console.error('OpenRouter fallback also failed:', orError);
            return `Error generating response: Gemini failed (${geminiError.message || geminiError}) and OpenRouter fallback failed (${orError.message || orError})`;
          }
        }
        return `Error generating response: Gemini failed (${geminiError.message || geminiError})`;
      }
    }

    // Neither is configured/initialized - fall back to mock
    if (hasOpenRouter) {
      try {
        return await this.generateTextViaOpenRouter(prompt, systemInstruction);
      } catch (orError: any) {
        return `Error generating response: OpenRouter failed (${orError.message || orError})`;
      }
    }

    return `[Mock Response] No AI provider is configured. Prompt: "${prompt.slice(0, 100)}..."`;
  }

  async generateJson<T>(prompt: string, systemInstruction?: string): Promise<T> {
    const provider = this.configService.get<string>('AI_PROVIDER') || 'gemini';
    const hasGemini = !!this.ai;
    const hasOpenRouter = !!this.configService.get<string>('OPENROUTER_API_KEY');

    if (provider === 'openrouter' && hasOpenRouter) {
      try {
        return await this.generateJsonViaOpenRouter<T>(prompt, systemInstruction);
      } catch (orError: any) {
        console.warn('OpenRouter generateJson failed, trying Gemini fallback...', orError);
        if (hasGemini) {
          try {
            return await this.generateJsonViaGemini<T>(prompt, systemInstruction);
          } catch (geminiError: any) {
            console.error('Gemini fallback also failed:', geminiError);
            throw new Error(`OpenRouter failed (${orError.message || orError}) and Gemini fallback failed (${geminiError.message || geminiError})`);
          }
        }
        throw orError;
      }
    }

    // Default: Gemini primary
    if (hasGemini) {
      try {
        return await this.generateJsonViaGemini<T>(prompt, systemInstruction);
      } catch (geminiError: any) {
        console.warn('Gemini generateJson failed, attempting OpenRouter fallback...', geminiError);
        if (hasOpenRouter) {
          try {
            return await this.generateJsonViaOpenRouter<T>(prompt, systemInstruction);
          } catch (orError: any) {
            console.error('OpenRouter JSON fallback also failed:', orError);
            throw new Error(`Gemini failed (${geminiError.message || geminiError}) and OpenRouter fallback failed (${orError.message || orError})`);
          }
        }
        throw geminiError;
      }
    }

    // Neither is configured/initialized - try OpenRouter as last resort or throw
    if (hasOpenRouter) {
      return await this.generateJsonViaOpenRouter<T>(prompt, systemInstruction);
    }

    throw new Error('No AI provider is configured. Please set GEMINI_API_KEY or OPENROUTER_API_KEY.');
  }

  /**
   * Fallback text generation helper using OpenRouter free models sequentially
   */
  private async generateTextViaOpenRouter(
    prompt: string,
    systemInstruction?: string,
  ): Promise<string> {
    const openRouterApiKey = this.configService.get<string>('OPENROUTER_API_KEY');
    if (!openRouterApiKey) {
      throw new Error('OPENROUTER_API_KEY is not set');
    }

    const messages = [];
    if (systemInstruction) {
      messages.push({ role: 'system', content: systemInstruction });
    }
    messages.push({ role: 'user', content: prompt });

    // Prioritized list of active free models (using different providers to avoid Venice 429 rate limits)
    const models = [
      'google/gemma-4-26b-a4b-it:free',
      'google/gemma-4-31b-it:free',
      'liquid/lfm-2.5-1.2b-instruct:free',
      'meta-llama/llama-3.3-70b-instruct:free',
      'meta-llama/llama-3.2-3b-instruct:free',
      'qwen/qwen3-coder:free',
    ];

    let lastError: any = null;
    
    // Try the prioritized models first
    for (const model of models) {
      try {
        console.log(`Attempting OpenRouter API call with model: ${model}`);
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openRouterApiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://edulink.portal',
            'X-Title': 'EduLink Placement Portal',
          },
          body: JSON.stringify({
            model: model,
            messages: messages,
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`OpenRouter API error for ${model}: ${response.status} - ${errorText}`);
        }

        const data: any = await response.json();
        if (data.choices && data.choices[0] && data.choices[0].message) {
          console.log(`OpenRouter call succeeded with model: ${model}`);
          return data.choices[0].message.content;
        }
        throw new Error(`Invalid response structure from OpenRouter for ${model}`);
      } catch (err) {
        console.warn(`OpenRouter call failed for model ${model}:`, err);
        lastError = err;
      }
    }

    // Dynamic fallback: if all static models fail, fetch the list of all available free models
    console.log('All static OpenRouter models failed or were rate-limited. Fetching all available free models dynamically...');
    try {
      const res = await fetch('https://openrouter.ai/api/v1/models');
      if (res.ok) {
        const data: any = await res.json();
        if (data && data.data) {
          const dynamicFreeModels = data.data
            .filter((m: any) => m.id.endsWith(':free') && !models.includes(m.id))
            .map((m: any) => m.id);
          
          for (const model of dynamicFreeModels) {
            try {
              console.log(`Attempting dynamic OpenRouter API call with model: ${model}`);
              const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${openRouterApiKey}`,
                  'Content-Type': 'application/json',
                  'HTTP-Referer': 'https://edulink.portal',
                  'X-Title': 'EduLink Placement Portal',
                },
                body: JSON.stringify({
                  model: model,
                  messages: messages,
                }),
              });

              if (response.ok) {
                const data: any = await response.json();
                if (data.choices && data.choices[0] && data.choices[0].message) {
                  console.log(`OpenRouter dynamic call succeeded with model: ${model}`);
                  return data.choices[0].message.content;
                }
              }
            } catch (err) {
              console.warn(`Dynamic OpenRouter call failed for model ${model}:`, err);
            }
          }
        }
      }
    } catch (dynamicErr) {
      console.error('Failed to fetch dynamic models from OpenRouter:', dynamicErr);
    }

    throw lastError || new Error('All OpenRouter models failed');
  }

  /**
   * Fallback JSON generation helper using OpenRouter free model
   */
  private async generateJsonViaOpenRouter<T>(
    prompt: string,
    systemInstruction?: string,
  ): Promise<T> {
    const text = await this.generateTextViaOpenRouter(
      prompt,
      (systemInstruction ? systemInstruction + '\n' : '') + 'Format your response strictly as a JSON object. Do not wrap it in markdown block tags like ```json.',
    );
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanText) as T;
  }
}
