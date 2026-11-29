import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { fetchFromWaqi } from "./index.ts";

Deno.test("fetchFromWaqi parses sample WAQI payload deterministically", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () =>
    Promise.resolve(
      new Response(
        JSON.stringify({
          status: "ok",
          data: {
            aqi: 18,
            attributions: [
              {
                url: "https://waqi.info/",
                name: "World Air Quality Index Project",
              },
            ],
            city: { name: "Beijing (北京)" },
            dominentpol: "o3",
            iaqi: {
              pm25: { v: 9 },
              t: { v: -1 },
              h: { v: 46 },
            },
          },
        }),
        { status: 200 },
      ),
    );

  try {
    const result = await fetchFromWaqi({ city: "Beijing" }, "test-token");
    assertEquals(result.coarse_city, "Beijing");
    assertEquals(result.us_aqi, 18);
    assertEquals(result.provider, "waqi");
    assertEquals(result.weather_json.temp_c, -1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
