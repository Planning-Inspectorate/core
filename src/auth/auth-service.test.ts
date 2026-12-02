// @ts-nocheck
import { ConfidentialClientApplication } from '@azure/msal-node';
import assert from 'node:assert';
import { describe, it } from 'node:test';
import { mockLogger } from '../testing/index.ts';
import { AuthService } from './auth-service.ts';

describe('AuthService', () => {
	const config = {
		authority: 'https://example.com/authority',
		clientId: 'client-id',
		clientSecret: 'client-secret',
		disabled: false,
		groups: { applicationAccess: 'group-1' },
		redirectUri: '/redirect',
		signoutUrl: '/signout'
	};

	const newAuthService = (overrides = {}) =>
		new AuthService({ config: { ...config, ...overrides }, logger: mockLogger(), redisClient: null });

	const mockTokenCache = (ctx) =>
		ctx.mock.method(ConfidentialClientApplication.prototype, 'getTokenCache', () => ({
			getAllAccounts: async () => []
		}));

	describe('acquireTokenByCode', () => {
		it('should pass the nonce in the MSAL request object, not the authorization-code payload', async (ctx) => {
			mockTokenCache(ctx);
			const result = { idTokenClaims: { nonce: 'nonce-1' } };
			const acquireTokenByCode = ctx.mock.method(
				ConfidentialClientApplication.prototype,
				'acquireTokenByCode',
				async () => result
			);

			const res = await newAuthService().acquireTokenByCode({
				code: 'msal_code',
				sessionId: 'session-1',
				nonce: 'nonce-1'
			});

			assert.strictEqual(res, result);
			assert.equal(acquireTokenByCode.mock.callCount(), 1);
			assert.deepStrictEqual(acquireTokenByCode.mock.calls[0].arguments, [
				{
					authority: 'https://example.com/authority',
					code: 'msal_code',
					nonce: 'nonce-1',
					redirectUri: '/redirect',
					scopes: ['User.Read']
				},
				{ code: 'msal_code' }
			]);
		});
	});
});
