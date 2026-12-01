import {buildV2} from '../src/v2/server.mjs';
buildV2({file:':memory:',env:{SYNTAGMA_ADMIN_PASSWORD:'test-only-company-password-123',ENABLE_LIVE:'0'},delay:5}).listen(4181,'127.0.0.1');
