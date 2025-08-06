const DEEPINFRA_API_URL = 'https://api.deepinfra.com/v1/inference/stability-ai/sdxl';

// Log environment variables (for debugging, remove in production)
console.log('Environment variables:', {
  hasApiKey: !!process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY,
  apiKeyPrefix: process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY?.substring(0, 5) + '...',
  nodeEnv: process.env.NODE_ENV,
  publicUrl: process.env.NEXT_PUBLIC_URL
});

export const generateDesign = async (prompt, roomType, style) => {
  try {
    // Get API key from environment or use a fallback (for testing only)
    const apiKey = process.env.NEXT_PUBLIC_DEEPINFRA_API_KEY || 'OYu92TD1R73VsV6ryP9nsMqdxZU8kcLB';
    
    if (!apiKey) {
      throw new Error('DeepInfra API key is not configured. Please check your .env.local file');
    }

    const requestBody = {
      prompt: `A ${style} ${roomType} interior design, ${prompt}, highly detailed, 4k, photorealistic, professional photography, ultra-realistic, 8k`,
      negative_prompt: 'blurry, low quality, distorted, deformed, text, watermark, lowres, bad anatomy, bad hands, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username',
      width: 1024,
      height: 1024,
      num_inference_steps: 30,
      guidance_scale: 7.5,
      num_images: 1
    };

    console.log('Sending request to DeepInfra with:', { 
      url: DEEPINFRA_API_URL,
      headers: { 'Content-Type': 'application/json' },
      body: { ...requestBody, prompt: requestBody.prompt.substring(0, 50) + '...' } // Log partial prompt
    });

    const response = await fetch(DEEPINFRA_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody)
    });

    const responseData = await response.json().catch(() => ({}));
    
    if (!response.ok) {
      console.error('DeepInfra API error:', {
        status: response.status,
        statusText: response.statusText,
        response: responseData
      });
      throw new Error(responseData.message || `API request failed with status ${response.status}`);
    }

    console.log('DeepInfra response:', {
      status: response.status,
      data: responseData
    });

    if (!responseData.images || !responseData.images[0]) {
      throw new Error('No image data in response');
    }

    return responseData.images[0];
  } catch (error) {
    console.error('Error in generateDesign:', {
      error: error.message,
      stack: error.stack,
      roomType,
      style,
      prompt: prompt.substring(0, 50) + '...'
    });
    throw error;
  }
};
