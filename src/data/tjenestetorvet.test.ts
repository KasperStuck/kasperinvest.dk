import { describe, expect, it, vi } from "vitest";
import { getSavingsCategories } from "./savings";

const query = vi.hoisted(() => vi.fn());
vi.mock("@/lib/convex", () => ({
	api: { affiliatePrograms: { listApproved: "listApproved" } },
	convex: { query },
}));

const current = {
	network: "adtraction",
	externalId: "2113747290",
	name: "New - Tjenestetorvet DK",
	trackingUrl: "https://go.adt212.net/t/t?a=2113747293&as=2056026217&t=2&tk=1",
	url: "https://tjenestetorvet.dk/stroem",
	savingsCategories: ["el", "mobil", "internet", "tv"],
};
const retiring = ["1994034379", "1994034027", "1994032440"].map((externalId) => ({
	...current,
	externalId,
	savingsCategories: ["internet"],
}));

describe("Tjenestetorvet on KasperInvest", () => {
	it("shows one verified product link per supported category during the transition", async () => {
		query.mockResolvedValueOnce([...retiring, current]);
		const categories = await getSavingsCategories();
		expect(categories.map(({ id, providers }) => [id, providers.map((p) => p.url)])).toEqual([
			[
				"el",
				[
					"https://go.adt212.net/t/t?a=2113747293&as=2056026217&t=2&tk=1&url=https://tjenestetorvet.dk/stroem/",
				],
			],
			[
				"mobil",
				[
					"https://go.adt212.net/t/t?a=2113747293&as=2056026217&t=2&tk=1&url=https://tjenestetorvet.dk/mobilabonnement/",
				],
			],
			[
				"internet",
				[
					"https://go.adt212.net/t/t?a=2113747293&as=2056026217&t=2&tk=1&url=https://tjenestetorvet.dk/bredbaand/",
				],
			],
		]);
	});

	it("does not revive retired links when approval disappears or affect other networks", async () => {
		const other = { ...retiring[0], network: "other", trackingUrl: "https://example.org/" };
		query.mockResolvedValueOnce([...retiring, other]);
		const categories = await getSavingsCategories();
		expect(categories).toHaveLength(1);
		expect(categories[0].providers).toMatchObject([{ network: "other", url: other.trackingUrl }]);
	});

	it("rejects links from a different channel or without tracking", async () => {
		query.mockResolvedValueOnce([
			{ ...current, trackingUrl: current.trackingUrl.replace("2056026217", "1999695848") },
			{ ...current, trackingUrl: undefined },
		]);
		expect(await getSavingsCategories()).toEqual([]);
	});
});
