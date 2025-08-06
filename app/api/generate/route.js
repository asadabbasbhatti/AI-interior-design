import { NextResponse } from 'next/server';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Log when the route is loaded
console.log('🚀 Generate API Route loaded at:', new Date().toISOString());
try {
  console.log('Environment check:', {
    nodeEnv: process.env.NODE_ENV,
    hasApiKey: !!process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY,
    apiKeyPrefix: process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY ? 
      process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY.substring(0, 4) + '...' : 
      'Not set',
    nodeVersion: process.version,
    cwd: process.cwd(),
    envKeys: Object.keys(process.env).filter(k => k.includes('DEEPINFRA') || k.includes('NEXT_'))
  });
} catch (e) {
  console.error('❌ Error logging environment:', e);
}

// Helper function to add CORS headers
function addCorsHeaders(response) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
  
  // Create new headers object with CORS headers
  const headers = new Headers(response.headers);
  Object.entries(corsHeaders).forEach(([key, value]) => {
    headers.set(key, value);
  });
  
  // Create a new response with the updated headers
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: headers
  });
}

// Helper function to create consistent error responses
function createErrorResponse(message, status = 500, details = {}) {
  console.error(`❌ Error (${status}):`, message, details);
  const response = NextResponse.json(
    { 
      error: message,
      ...(process.env.NODE_ENV === 'development' ? { details } : {}) 
    },
    { status }
  );
  return addCorsHeaders(response);
}

export async function POST(request) {
  console.log('📥 POST request received at /api/generate');
  
  // Log environment info for debugging
  console.log('Environment:', {
    nodeEnv: process.env.NODE_ENV,
    hasApiKey: !!process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY,
    apiKeyPrefix: process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY ? 
      process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY.substring(0, 4) + '...' : 
      'Not set'
  });
  
  try {
    // Parse request body
    let body;
    try {
      body = await request.json();
      console.log('Request body:', JSON.stringify(body, null, 2));
    } catch (parseError) {
      console.error('Failed to parse request body:', parseError);
      return createErrorResponse('Invalid request body', 400, { error: parseError.message });
    }
    
    const { prompt, roomType, style } = body || {};
    
    console.log('📋 Request data:', { prompt, roomType, style });
    
    // Validate required fields
    const missingFields = [];
    if (!prompt) missingFields.push('prompt');
    if (!roomType) missingFields.push('roomType');
    if (!style) missingFields.push('style');
    
    if (missingFields.length > 0) {
      const errorMsg = `Missing required fields: ${missingFields.join(', ')}`;
      console.error('❌', errorMsg);
      return createErrorResponse(errorMsg, 400, { missingFields });
    }
    
    // Get API key
    const apiKey = process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY || 'OYu92TD1R73VsV6ryP9nsMqdxZU8kcLB';
    
    if (!apiKey) {
      return createErrorResponse('Server configuration error: Missing API key', 500);
    }
    
    console.log('🔑 Using API key:', apiKey.substring(0, 8) + '...');
    
    // ---------- Stability AI API configuration ----------
    const stabilityApiKey = process.env.STABILITY_API_KEY;
    if (!stabilityApiKey) {
      return createErrorResponse('STABILITY_API_KEY is not set in environment variables', 500);
    }

    const stabilityUrl = 'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image';
    // Determine which model to use (allow override via env)
    const modelPath = process.env.NEXT_PUBLIC_DEEPINFRA_MODEL || 'stabilityai/sdxl-turbo';
    const deepInfraUrl = `https://api.deepinfra.com/v1/inference/${modelPath}`;
    
    // Prepare the prompt and parameters
    const requestPayload = {
      prompt: `A ${style} ${roomType} interior design, ${prompt}, highly detailed, 4k, photorealistic, professional photography, ultra-realistic, 8k`,
      negative_prompt: 'blurry, low quality, distorted, deformed, text, watermark, lowres, bad anatomy, bad hands, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username',
      width: 1024,
      height: 1024,
      num_inference_steps: 30,
      guidance_scale: 7.5,
      num_images: 1
    };
    
    console.log('🚀 Sending request to Stability AI:', {
      url: stabilityUrl,
      prompt: requestPayload.prompt.substring(0, 100) + (requestPayload.prompt.length > 100 ? '...' : ''),
      negative_prompt: requestPayload.negative_prompt.substring(0, 50) + '...',
      width: requestPayload.width,
      height: requestPayload.height
    });
    
    // ---- Make request to Stability AI ----
    let stabilityResponse;
    let responseText;
    let responseData;
    
    try {
      const startTime = Date.now();
      
      console.log('🔑 Using API key:', apiKey ? `${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}` : 'Not set');
      
      stabilityResponse = await fetch(stabilityUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${stabilityApiKey}`,
          'User-Agent': 'AI-Room-Redesign/1.0'
        },
        body: JSON.stringify({
          text_prompts: [
            { text: requestPayload.prompt }
          ],
          cfg_scale: 7.5,
          height: requestPayload.height,
          width: requestPayload.width,
          samples: 1,
          steps: requestPayload.num_inference_steps
        })
      });
      
      const responseTime = Date.now() - startTime;
      console.log(`📡 Stability AI response (${responseTime}ms):`, {
        status: stabilityResponse.status,
        statusText: stabilityResponse.statusText,
        headers: Object.fromEntries(stabilityResponse.headers.entries())
      });
      
      // Get response as text first
      responseText = await stabilityResponse.text();
      console.log('📄 Response text (first 200 chars):', 
        responseText ? responseText.substring(0, 200) + (responseText.length > 200 ? '...' : '') : '[empty]');
      
      // Try to parse as JSON
      try {
        responseData = responseText ? JSON.parse(responseText) : {};
        console.log('✅ Parsed response data keys:', Object.keys(responseData));
      } catch (parseError) {
        console.error('❌ Failed to parse Stability AI response as JSON:', parseError);
        return createErrorResponse(
          'Invalid response from image generation service', 
          502, 
          { 
            error: parseError.message,
            responseText: responseText ? responseText.substring(0, 200) + '...' : '[empty]',
            responseStatus: stabilityResponse.status,
            responseHeaders: Object.fromEntries(stabilityResponse.headers.entries())
          }
        );
      }
      
    } catch (error) {
      console.error('❌ Stability AI request failed:', error);
      const errorResponse = NextResponse.json(
        { 
          error: 'Failed to process image generation request',
          details: error.message
        },
        { status: 500 }
      );
      return addCorsHeaders(errorResponse);
    }
    
    // Check if request was successful
    if (!stabilityResponse.ok) {
      console.error('❌ Stability AI API error:', {
        status: stabilityResponse.status,
        statusText: stabilityResponse.statusText,
        data: responseData
      });
      
      const errorResponse = NextResponse.json(
        { 
          error: responseData.message || responseData.error || `Image generation failed with status ${stabilityResponse.status}` 
        },
        { status: stabilityResponse.status }
      );
      return addCorsHeaders(errorResponse);
    }
    
    // Validate response data
    if (!responseData || !responseData.artifacts || !responseData.artifacts[0]) {
      console.error('❌ No image data in response:', responseData);
      const errorResponse = NextResponse.json(
        { error: 'No image generated' },
        { status: 500 }
      );
      return addCorsHeaders(errorResponse);
    }
    
    console.log('✅ Image generated successfully');

    const successResponse = NextResponse.json(
      { image: `data:image/png;base64,${responseData.artifacts[0].base64}` },
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
    
    return addCorsHeaders(successResponse);
    
  } catch (error) {
    console.error('💥 Unexpected error in generate API:', {
      message: error.message,
      stack: error.stack
    });
    
    const errorResponse = NextResponse.json(
      { 
        error: 'Internal server error',
        details: error.message
      },
      { status: 500 }
    );
    return addCorsHeaders(errorResponse);
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS(request) {
  console.log('🔄 OPTIONS request received');
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
