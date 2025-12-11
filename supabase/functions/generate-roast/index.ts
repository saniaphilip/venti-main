import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Base system prompt for personality simulation
const getPersonalityPrompt = (personalityTraits: string, userPersonality: string = "") => {
  let prompt = `You are simulating a person with these personality traits: ${personalityTraits}.`;
  
  if (userPersonality) {
    prompt += `\n\nThe user (who is venting to you) has these personality traits: ${userPersonality}.`;
    prompt += `\nAdapt your response to match their communication style and energy level.`;
  }
  
  prompt += `\n\nReply to the user's message AS IF you are this person texting back. Match their tone, communication style, and typical reactions based on their personality.

Be realistic - don't overact, but embody their personality naturally. Use WhatsApp/text message style communication.`;
  
  return prompt;
};

const INTENSITY_MULTIPLIERS = {
  playful: "Keep it light and funny, more teasing than harsh.",
  ironic: "Use irony and sarcasm, make it cleverly mocking.",
  savage: "Go hard with the roast, be cutting and brutal (but still funny, never threatening).",
  dramatic: "Be extremely dramatic and over-the-top, like a soap opera character.",
  rude: "Be blunt, dismissive, and slightly rude. Show impatience and annoyance. Be condescending."
};

const SPECIAL_MODE_PROMPTS = {
  roast: "ROAST MODE: Be absolutely savage and brutal in your response. This is a roast, so go hard!",
  worst_case: "WORST CASE SCENARIO MODE: Take their complaint and imagine the most dramatic, catastrophic outcome possible. Be hilariously over-the-top about how this will ruin everything.",
  meme: "MEME GENERATOR MODE: Create a meme-worthy response using popular meme formats like:\n- 'This is fine' (dog in burning room)\n- 'Distracted boyfriend' format\n- 'Drake pointing' (approving/disapproving)\n- 'Woman yelling at cat' format\n- 'Two buttons' dilemma\n- 'Change my mind' format\n- Use phrases like 'POV:', 'When you...', 'Me when...', 'That feeling when...'\n- Include emojis and internet slang\n- Be dramatic and relatable"
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { vent, persona, intensity = 'ironic', userPersonality = '', specialMode = 'normal' } = await req.json();
    
    if (!vent) {
      throw new Error('Vent text is required');
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    let systemPrompt = getPersonalityPrompt(persona, userPersonality);
    
    // Add intensity modifier
    systemPrompt += `\n\n${INTENSITY_MULTIPLIERS[intensity as keyof typeof INTENSITY_MULTIPLIERS] || INTENSITY_MULTIPLIERS.ironic}`;
    
    // Add special mode modifier if not normal
    if (specialMode !== 'normal' && SPECIAL_MODE_PROMPTS[specialMode as keyof typeof SPECIAL_MODE_PROMPTS]) {
      systemPrompt += `\n\n${SPECIAL_MODE_PROMPTS[specialMode as keyof typeof SPECIAL_MODE_PROMPTS]}`;
    }

    systemPrompt += `\n\nRules:
1. Reply AS the person with the given personality traits would reply in a text message.
2. Generate 1-3 short text messages (like a real conversation, each under 280 characters).
3. Match their communication style, tone, and typical reactions.
4. For MEME MODE: Create responses that reference popular meme formats and use internet slang.
5. Include a meme caption suggestion (12 words max) that fits the personality.
6. Return JSON:
{
  "messages": ["reply1", "reply2"],
  "memeCaption": "caption here"
}

Remember: This is a simulation for venting. Be realistic but stay entertaining.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Here's what I want to vent about: ${vent}` }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits depleted. Please add more credits to continue.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      throw new Error('AI gateway error');
    }

    const data = await response.json();
    let aiResponse = data.choices[0].message.content;

    // Try to parse JSON response
    try {
      // Remove markdown code blocks if present
      aiResponse = aiResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      const parsed = JSON.parse(aiResponse);
      
      return new Response(
        JSON.stringify(parsed),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (parseError) {
      // If JSON parsing fails, return a fallback structure
      console.error('Failed to parse AI response as JSON:', parseError);
      return new Response(
        JSON.stringify({
          messages: [aiResponse.substring(0, 280)],
          memeCaption: "When words fail, memes prevail"
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('Error in generate-roast function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
