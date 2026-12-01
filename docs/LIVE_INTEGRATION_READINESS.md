# Live Integration Readiness — Phase 1

Separate successor to PR #16 head b15510b962772e8dfc35aa6b85428ed93b081ef1; preserve beta and visual acceptance runs. Default remains demo. No live inference, model installation, account connection, credentials or deployment during development. Existing Codex/Claude/Gemini Gateway and Gemini/Anthropic API adapters remain; corrected labels avoid implying subscription/API entitlement. New providers join existing registry, agent assignment, explicit live approval and v2 attempt/token ledger. Existing quotas count attempts, not money. Do not expose the service publicly.

## New adapters
- OpenRouter: one exact named vendor/model:free slug, excluding router aliases and presets. Set ENABLE_LIVE=1, OPENROUTER_API_KEY and OPENROUTER_MODEL in local .env only. No paid model or application retries/fallbacks. POST fixed official chat-completions endpoint, max_completion_tokens=2048, require_parameters=true, allow_fallbacks=false, data_collection=deny, max_price prompt/completion/request/image zero. No client tools/plugins requested. Availability and provider enforcement are not verified; account-level routing, billing, BYOK and pricing policies still require review. Use an appropriately limited key; no promise of unlimited/guaranteed free usage. A nonzero reported cost rejects the response, not a refund or preventive guarantee.
- Ollama: trusted local server only (127.0.0.1, configurable port, default 11434). Set explicit installed model tag in OLLAMA_MODEL. Names containing cloud rejected; model name and loopback alone cannot establish offline inference. Configure Ollama offline and independently verify its actual model/runtime, network and permissions. No install/pull commands. Request native /api/chat with num_predict=2048, stream=false, no tools.
- Both: exact model and normal stop required, reject incomplete outputs/tool calls, bounded 256 KiB prompt/512 KiB JSON response/24000 output characters, 90-second generation timeout, no redirects, sanitized errors. Token metadata is recorded where reported. Missing usage is unknown, not zero. Model configuration is server-side; one model per adapter in this increment. Restart after changes.

## Metadata checks (explicitly initiated by local administrator)
Run npm run doctor (configuration only, no network). For an enabled new adapter, run:
```
npm run doctor -- --probe=ollama
npm run doctor -- --probe=openrouter
```
Ollama GET /api/tags checks configured name present; OpenRouter GET /api/v1/key checks key endpoint response without exposing balance or labels. No inference; does not verify model availability, quota, price or actual runtime. No automatic probes in UI. Existing doctor:gateway is separate. Keep credentials in local .env; never share or commit them. Provider panel shows nonsecret configured model and transport for new adapters.

## OpenClaw boundary
Gateway HTTP endpoints must be explicitly enabled; gateway credentials are operator-level, not per-agent sandbox credentials. A text-only prompt is not a tool permission boundary on an external runtime. Use dedicated restricted agents, disable unwanted tools, filesystem/network access and review gateway auth and billing independently. ChatGPT/Claude subscriptions do not automatically confer free API use. Native CLI integration remains future work.

## Acceptance
Seven local Node 22.16.0 adapter tests passed, including real loopback HTTP fixture and injected OpenRouter response. No external live requests. Two provider-dispatch/beta regression tests added; full integrated CI not yet executed. Real account authentication, actual model generation, latency, output quality, quotas and billing require explicit separate acceptance. No merge or publication.

Protocol references: https://openrouter.ai/docs/api/api-reference/chat/send-chat-completion-request ; https://openrouter.ai/docs/guides/routing/provider-selection ; https://openrouter.ai/docs/api/api-reference/api-keys/get-current-key ; https://docs.ollama.com/api/chat ; https://docs.ollama.com/api/tags ; https://docs.openclaw.ai/gateway/openai-http-api .
