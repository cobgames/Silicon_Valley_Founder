/**
 * Example usage of the AI service layer
 */

import {
  generateCardImageWithPipeline,
  generateCardImagesBatch,
  getGenerationHistory,
  getGenerationById,
  setProjectConfig,
  initializeConfig,
} from './';

// ============================================================================
// Example 1: Generate a single card image
// ============================================================================

async function example1_generateSingleCard() {
  console.log('Example 1: Generate a single card image');

  const result = await generateCardImageWithPipeline({
    projectId: 'sv-founder',
    assetType: 'card',
    assetId: 'role_dev_001',

    // Stage 1: Prompt generation
    promptGeneration: {
      gameStyle: 'Modern tech startup aesthetic, sleek and professional',
      cardContext:
        'A software developer working late at night on their laptop, surrounded by energy drinks and code on multiple monitors',
      themeId: 'modern-tech',
      styleGuide: 'Cinematic lighting, shallow depth of field, realistic photography',
    },

    // Stage 2: Image generation
    imageGeneration: {
      aspectRatio: '9:16',
      numImages: 1,
    },

    // Stage 3: Post-processing
    postProcessing: {
      resize: { width: 512, height: 910 },
      format: 'webp',
      quality: 85,
    },

    // Metadata
    tags: ['developer', 'late-night', 'coding'],
    createdBy: 'system',
  });

  console.log('Generated image:', result.finalAsset.path);
  console.log('Generation ID:', result.id);
  console.log('Enhanced prompt:', result.stage1.enhancedPrompt);
}

// ============================================================================
// Example 2: Batch generate multiple cards
// ============================================================================

async function example2_batchGenerate() {
  console.log('Example 2: Batch generate multiple cards');

  const cards = [
    {
      id: 'role_dev_001',
      context: 'A developer working late at night',
    },
    {
      id: 'role_designer_001',
      context: 'A UI/UX designer sketching wireframes',
    },
    {
      id: 'role_pm_001',
      context: 'A product manager in a meeting',
    },
  ];

  const configs = cards.map((card) => ({
    projectId: 'sv-founder',
    assetType: 'card' as const,
    assetId: card.id,
    promptGeneration: {
      gameStyle: 'Modern tech startup aesthetic',
      cardContext: card.context,
      themeId: 'modern-tech',
    },
    imageGeneration: {
      aspectRatio: '9:16' as const,
    },
    postProcessing: {
      resize: { width: 512, height: 910 },
      format: 'webp' as const,
      quality: 85,
    },
  }));

  const results = await generateCardImagesBatch(configs, 2); // 2 concurrent generations

  console.log(`Generated ${results.length} images`);
  results.forEach((result) => {
    console.log(`- ${result.id}: ${result.finalAsset.path}`);
  });
}

// ============================================================================
// Example 3: Query generation history
// ============================================================================

async function example3_queryHistory() {
  console.log('Example 3: Query generation history');

  // Get all generations for a specific card
  const history = await getGenerationHistory({
    projectId: 'sv-founder',
    assetType: 'card',
    assetId: 'role_dev_001',
  });

  console.log(`Found ${history.total} generations`);
  history.records.forEach((record) => {
    console.log(`- ${record.id} (${new Date(record.metadata.createdAt).toISOString()})`);
    console.log(`  Prompt: ${record.stage1.output.enhancedPrompt}`);
    console.log(`  Model: ${record.stage2.model}`);
  });
}

// ============================================================================
// Example 4: Reverse lookup by generation ID
// ============================================================================

async function example4_reverseLookup() {
  console.log('Example 4: Reverse lookup by generation ID');

  const generationId = 'gen_1707123456789_abc123';
  const record = await getGenerationById(generationId);

  if (record) {
    console.log('Generation details:');
    console.log('- Project:', record.projectId);
    console.log('- Asset:', `${record.assetType}/${record.assetId}`);
    console.log('- Created:', new Date(record.metadata.createdAt).toISOString());
    console.log('\nStage 1 (Prompt Generation):');
    console.log('- Input:', record.stage1.input.cardContext);
    console.log('- Output:', record.stage1.output.enhancedPrompt);
    console.log('- Model:', record.stage1.model);
    console.log('\nStage 2 (Image Generation):');
    console.log('- Raw image:', record.stage2.output.rawImagePath);
    console.log('- Model:', record.stage2.model);
    console.log('- Seed:', record.stage2.output.seed);
    console.log('\nStage 3 (Post-processing):');
    console.log('- Operations:', record.stage3.operations.length);
    console.log('- Final image:', record.finalAsset.path);
  } else {
    console.log('Generation not found');
  }
}

// ============================================================================
// Example 5: Project-specific configuration
// ============================================================================

async function example5_projectConfig() {
  console.log('Example 5: Project-specific configuration');

  // Configure different models for different projects
  setProjectConfig('sv-founder', {
    promptModel: 'gemini-1.5-flash',
    imageModel: 'imagen-3.0-generate-001',
    textProvider: 'gemini',
    imageProvider: 'gemini',
  });

  setProjectConfig('warring-realms', {
    promptModel: 'gpt-4',
    imageModel: 'stable-diffusion-xl',
    textProvider: 'openai',
    imageProvider: 'stable-diffusion',
  });

  console.log('Project configurations set');
}

// ============================================================================
// Example 6: Initialize configuration
// ============================================================================

async function example6_initConfig() {
  console.log('Example 6: Initialize configuration');

  // Initialize from .ai-config.json and environment variables
  const config = await initializeConfig();

  console.log('Configuration loaded:');
  console.log('- Text provider:', config.text.defaultProvider);
  console.log('- Image provider:', config.image.defaultProvider);
  console.log('- Cache enabled:', config.cache.enabled);
  console.log('- Retry attempts:', config.retry.maxAttempts);
}

// ============================================================================
// Run examples
// ============================================================================

async function runExamples() {
  try {
    await example6_initConfig();
    console.log('\n---\n');

    await example5_projectConfig();
    console.log('\n---\n');

    // Uncomment to run generation examples (requires API keys)
    // await example1_generateSingleCard();
    // console.log('\n---\n');

    // await example2_batchGenerate();
    // console.log('\n---\n');

    // await example3_queryHistory();
    // console.log('\n---\n');

    // await example4_reverseLookup();
  } catch (error) {
    console.error('Example failed:', error);
  }
}

// Export for use in other files
export {
  example1_generateSingleCard,
  example2_batchGenerate,
  example3_queryHistory,
  example4_reverseLookup,
  example5_projectConfig,
  example6_initConfig,
};
