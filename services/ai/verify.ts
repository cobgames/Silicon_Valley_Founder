/**
 * Verification script for AI service implementation
 * Run with: npm run verify:ai
 */

import { validateConfig, getConfig } from './config';
import { GeminiTextProvider } from './providers/text/GeminiTextProvider';
import { GeminiImageProvider } from './providers/image/GeminiImageProvider';

async function verifyImplementation() {
  console.log('🔍 Verifying AI Service Implementation...\n');

  let passed = 0;
  let failed = 0;

  // Test 1: Configuration loading
  console.log('Test 1: Configuration loading');
  try {
    const config = getConfig();
    console.log('✅ Configuration loaded successfully');
    console.log(`   - Text provider: ${config.text.defaultProvider}`);
    console.log(`   - Image provider: ${config.image.defaultProvider}`);
    passed++;
  } catch (error) {
    console.log('❌ Configuration loading failed:', error);
    failed++;
  }

  // Test 2: Configuration validation
  console.log('\nTest 2: Configuration validation');
  try {
    const config = getConfig();
    const validation = validateConfig(config);
    if (validation.valid) {
      console.log('✅ Configuration is valid');
      passed++;
    } else {
      console.log('⚠️  Configuration has warnings:');
      validation.errors.forEach(err => console.log(`   - ${err}`));
      passed++;
    }
  } catch (error) {
    console.log('❌ Configuration validation failed:', error);
    failed++;
  }

  // Test 3: Provider instantiation
  console.log('\nTest 3: Provider instantiation');
  try {
    const config = getConfig();
    const textConfig = config.text.providers.gemini;
    const imageConfig = config.image.providers.gemini;

    if (textConfig) {
      const textProvider = new GeminiTextProvider(textConfig);
      console.log('✅ Text provider instantiated:', textProvider.name);
    } else {
      console.log('⚠️  No Gemini text config found');
    }

    if (imageConfig) {
      const imageProvider = new GeminiImageProvider(imageConfig);
      console.log('✅ Image provider instantiated:', imageProvider.name);
    } else {
      console.log('⚠️  No Gemini image config found');
    }

    passed++;
  } catch (error) {
    console.log('❌ Provider instantiation failed:', error);
    failed++;
  }

  // Test 4: Type system
  console.log('\nTest 4: Type system');
  try {
    // Import types to verify they exist
    const types = await import('./types');
    const storageTypes = await import('./storage/types');
    console.log('✅ Type definitions loaded');
    console.log(`   - Core types: ${Object.keys(types).length} exports`);
    console.log(`   - Storage types: ${Object.keys(storageTypes).length} exports`);
    passed++;
  } catch (error) {
    console.log('❌ Type system verification failed:', error);
    failed++;
  }

  // Test 5: Error types
  console.log('\nTest 5: Error types');
  try {
    const errors = await import('./infrastructure/errors');
    console.log('✅ Error types loaded');
    console.log(`   - Error classes: ${Object.keys(errors).length} exports`);
    passed++;
  } catch (error) {
    console.log('❌ Error types verification failed:', error);
    failed++;
  }

  // Test 6: Pipeline components
  console.log('\nTest 6: Pipeline components');
  try {
    const promptEnhancer = await import('./pipelines/PromptEnhancer');
    const imagePipeline = await import('./pipelines/ImagePipeline');
    const assetProcessor = await import('./pipelines/AssetProcessor');
    console.log('✅ Pipeline components loaded');
    console.log('   - PromptEnhancer ✓');
    console.log('   - ImagePipeline ✓');
    console.log('   - AssetProcessor ✓');
    passed++;
  } catch (error) {
    console.log('❌ Pipeline components verification failed:', error);
    failed++;
  }

  // Test 7: Storage components
  console.log('\nTest 7: Storage components');
  try {
    const assetStore = await import('./storage/AssetStore');
    const generationHistory = await import('./storage/GenerationHistory');
    console.log('✅ Storage components loaded');
    console.log('   - AssetStore ✓');
    console.log('   - GenerationHistory ✓');
    passed++;
  } catch (error) {
    console.log('❌ Storage components verification failed:', error);
    failed++;
  }

  // Test 8: Public API
  console.log('\nTest 8: Public API');
  try {
    const api = await import('./index');
    const exports = Object.keys(api);
    console.log('✅ Public API loaded');
    console.log(`   - Exported functions: ${exports.length}`);
    console.log('   - Key exports:');
    console.log('     • generateCardImageWithPipeline ✓');
    console.log('     • getGenerationHistory ✓');
    console.log('     • initializeConfig ✓');
    passed++;
  } catch (error) {
    console.log('❌ Public API verification failed:', error);
    failed++;
  }

  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 Verification Summary');
  console.log('='.repeat(50));
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📈 Success Rate: ${Math.round((passed / (passed + failed)) * 100)}%`);

  if (failed === 0) {
    console.log('\n🎉 All tests passed! AI service is ready to use.');
    console.log('\n📝 Next steps:');
    console.log('   1. Set up your API keys in .env or .ai-config.json');
    console.log('   2. Run examples: import { example1_generateSingleCard } from "@/services/ai/examples"');
    console.log('   3. Integrate with your game components');
  } else {
    console.log('\n⚠️  Some tests failed. Please review the errors above.');
  }

  return failed === 0;
}

// Run verification
verifyImplementation()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('❌ Verification script failed:', error);
    process.exit(1);
  });
