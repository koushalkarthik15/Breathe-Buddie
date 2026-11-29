import { describe, expect, it } from "vitest";
import {
  getIndiaNaqiBand,
  getUsAqiBand,
  normalizePollutants,
  usPm25IndexToUgm3,
} from "../normalize";

describe("Deterministic AQI normalization", () => {
  it("computes India NAQI and US AQI from PM2.5 = 121 ug/m3", () => {
    const res = normalizePollutants({ pm25: 121 });

    expect(res.india_naqi).toBe(302);
    expect(res.naqi_band).toBe("Very Poor");
    expect(res.us_aqi).toBe(197);
    expect(res.us_band).toBe("Unhealthy");
    expect(res.dominant_pollutant).toBe("PM2.5");
  });

  it("clamps extreme concentrations at 500", () => {
    const res = normalizePollutants({ pm25: 750 });
    expect(res.india_naqi).toBe(500);
    expect(res.us_aqi).toBe(500);
    expect(res.naqi_band).toBe("Severe");
    expect(res.us_band).toBe("Hazardous");
  });

  it("inverts WAQI PM2.5 sub-index to ug/m3 deterministically", () => {
    expect(usPm25IndexToUgm3(50)).toBe(9);
    expect(usPm25IndexToUgm3(100)).toBe(35.4);
  });

  it("classifies band boundaries accurately", () => {
    expect(getIndiaNaqiBand(50)).toBe("Good");
    expect(getIndiaNaqiBand(100)).toBe("Satisfactory");
    expect(getIndiaNaqiBand(250)).toBe("Poor");
    expect(getUsAqiBand(125)).toBe("Sensitive");
  });
});
