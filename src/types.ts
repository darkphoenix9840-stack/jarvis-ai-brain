/**
 * Type definitions for the LLM chat application.
 */

export interface Env {
	/** Secret used only by the authenticated OMA adapter endpoint. */
	JARVIS_OMA_TOKEN?: string;
	/** Privacy-filtered, opt-in product analytics dataset. */
	ANALYTICS: AnalyticsEngineDataset;
	/** Approximate per-edge abuse limiter for the public analytics ingestion endpoint. */
	ANALYTICS_RATE_LIMITER: RateLimit;
	/**
	 * Binding for the Workers AI API.
	 */
	AI: Ai;

	/**
	 * Binding for static assets.
	 */
	ASSETS: { fetch: (request: Request) => Promise<Response> };

	/**
	 * Binding for JARVIS D1 memory database.
	 */
	DB: D1Database;
}

/**
 * Represents a chat message.
 */
export interface ChatMessage {
	role: "system" | "user" | "assistant";
	content: string;
}
