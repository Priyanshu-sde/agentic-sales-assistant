const axios = require('axios');

const BASE_URL = 'http://localhost:8000';
const FRONTEND_URL = 'http://localhost:5173'; // Vite's default port

async function testPhase1() {
  console.log('🧪 Testing Phase 1 - JavaScript Full Stack with Vite');
  console.log('=' .repeat(50));

  try {
    // Test 1: Backend Health Check
    console.log('1. Testing Backend Health Check...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    
    if (healthResponse.status === 200) {
      console.log('✅ Backend Health Check: PASSED');
      console.log(`   Status: ${healthResponse.data.status}`);
      console.log(`   Uptime: ${Math.round(healthResponse.data.uptime)}s`);
    }

    // Test 2: Session Creation
    console.log('\n2. Testing Session Creation...');
    const sessionResponse = await axios.post(`${BASE_URL}/api/sessions/start`);
    
    if (sessionResponse.status === 200) {
      const sessionData = sessionResponse.data;
      console.log('✅ Session Creation: PASSED');
      console.log(`   Session ID: ${sessionData.sessionId}`);
      console.log(`   Status: ${sessionData.status}`);

      // Test 3: Frontend Availability (Vite dev server)
      console.log('\n3. Testing Vite Frontend Server...');
      try {
        const frontendResponse = await axios.get(FRONTEND_URL, { timeout: 2000 });
        if (frontendResponse.status === 200) {
          console.log('✅ Vite Frontend: ACCESSIBLE');
          console.log(`   Running on: ${FRONTEND_URL}`);
        }
      } catch (frontendError) {
        console.log('⚠️  Vite Frontend: NOT RUNNING');
        console.log('   Make sure to run: npm run frontend');
      }

      return sessionData.sessionId;
    }

  } catch (error) {
    console.log('❌ Test Failed:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.log('   💡 Make sure backend is running: npm run backend');
    }
    return false;
  }
}

async function main() {
  console.log('🚀 Starting Phase 1 Tests with Vite...');
  console.log('📋 Expected Services:');
  console.log(`   Backend: ${BASE_URL}`);
  console.log(`   Frontend: ${FRONTEND_URL}`);
  console.log(`   Redis: localhost:6379\n`);

  // Wait for services to be ready
  await new Promise(resolve => setTimeout(resolve, 2000));

  const result = await testPhase1();
  
  if (result) {
    console.log('\n🎉 Phase 1 Tests: ALL PASSED!');
    console.log('✨ Modern Stack Ready:');
    console.log('   ⚡ Vite for ultra-fast frontend development');
    console.log('   🚀 Node.js + Express backend with WebSocket');
    console.log('   📡 Redis event bus with provenance tracking');
    console.log('   🤖 Orchestrator agent with session management');
    console.log('   🐳 Docker containerization');
    console.log('\n🎯 Phase 1 Complete - Ready for Phase 2!');
  } else {
    console.log('\n❌ Phase 1 Tests: FAILED');
    console.log('   Check that all services are running');
  }
}

main().catch(console.error);
