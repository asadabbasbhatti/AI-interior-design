import Replicate from 'replicate';

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

export const generateDesign = async (prompt, roomType, style) => {
  try {
    const output = await replicate.run(
      'stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b',
      {
        input: {
          prompt: `A ${style} ${roomType} interior design, ${prompt}, highly detailed, 4k, photorealistic, professional photography`,
          negative_prompt: 'blurry, low quality, distorted, deformed, text, watermark',
          width: 1024,
          height: 1024,
          num_outputs: 1,
          num_inference_steps: 50,
          guidance_scale: 7.5,
        }
      }
    );
    return output[0];
  } catch (error) {
    console.error('Error generating design:', error);
    throw error;
  }
};
