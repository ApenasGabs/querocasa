import { describe, expect, it } from "vitest";
import {
  extractNeighborhood,
  inferPropertyType,
  normalizeListingInput,
  normalizeText,
  parseAreaM2,
  parseBrlToCents,
  sanitizeCanonicalUrl,
} from "./normalizer.ts";

describe("normalizer", () => {
  it("normalizes accents and punctuation for search", () => {
    expect(normalizeText("Parque São Jorge — Campinas/SP")).toBe(
      "parque sao jorge campinas sp"
    );
    expect(normalizeText("Jardim Chácara da Barra")).toBe(
      "jardim chacara da barra"
    );
  });

  it("parses Brazilian currency formats safely", () => {
    expect(parseBrlToCents("R$ 450.000")).toBe(45000000);
    expect(parseBrlToCents("R$ 3.800,50")).toBe(380050);
    expect(parseBrlToCents(293000)).toBe(29300000);
    expect(parseBrlToCents("consulte")).toBeNull();
    expect(parseBrlToCents("")).toBeNull();
  });

  it("parses area strings cleanly", () => {
    expect(parseAreaM2("120 m²")).toBe(120);
    expect(parseAreaM2("1.050,5 m²")).toBe(1050.5);
    expect(parseAreaM2("65.5 m²")).toBe(65.5);
    expect(parseAreaM2(null)).toBeNull();
  });

  it("rejects synthetic house-item-* links and strips tracking params without touching reference", () => {
    expect(
      sanitizeCanonicalUrl("https://www.zapimoveis.com.br/imovel/house-item-7")
    ).toBeNull();
    expect(
      sanitizeCanonicalUrl(
        "https://www.zapimoveis.com.br/imovel/venda-casa-id-2733781297/?source=ranking%2Crp&utm_source=foo&reference=abc#bar"
      )
    ).toBe(
      "https://www.zapimoveis.com.br/imovel/venda-casa-id-2733781297?reference=abc"
    );
  });

  it("extracts clean neighborhood names from noisy portal titles", () => {
    expect(
      extractNeighborhood(
        "Casa para comprar com 120 m², 2 quartos, 1 banheiro, 2 vagas em\nJardim Shangai, Campinas"
      )
    ).toBe("Jardim Shangai");
    expect(extractNeighborhood("Campinas, Parque São Jorge")).toBe(
      "Parque São Jorge"
    );
    expect(
      extractNeighborhood("Rua X - Vila Industrial, Campinas - SP")
    ).toBe("Vila Industrial");
  });

  it("normalizes legacy portuguese description keys without NaN", () => {
    const normalized = normalizeListingInput("zap", "sale", {
      link: "https://www.zapimoveis.com.br/imovel/venda-casa-id-123456/",
      address:
        "Casa para comprar com 120 m², 3 quartos em\nJardim Shangai, Campinas",
      price: "R$ 350.000",
      description: [
        { "Tamanho do imóvel": "120 m²" },
        { "Quantidade de quartos": "3" },
        { "Quantidade de banheiros": "2" },
        { "Quantidade de vagas de garagem": "1" },
      ],
      images: ["https://example.com/a.webp", "invalid-url"],
    });

    expect(normalized).not.toBeNull();
    expect(normalized?.neighborhood).toBe("Jardim Shangai");
    expect(normalized?.neighborhoodNorm).toBe("jardim shangai");
    expect(normalized?.priceCents).toBe(35000000);
    expect(normalized?.areaM2).toBe(120);
    expect(normalized?.rooms).toBe(3);
    expect(normalized?.bathrooms).toBe(2);
    expect(normalized?.parkingSpaces).toBe(1);
    expect(normalized?.images).toEqual(["https://example.com/a.webp"]);
  });

  it("drops items whose only URL is synthetic house-item-N (Issue #51)", () => {
    expect(
      normalizeListingInput("zap", "sale", {
        link: "https://www.zapimoveis.com.br/imovel/house-item-12",
        price: "300000",
      })
    ).toBeNull();
  });

  it("infers property types (house, apartment, kitnet, other)", () => {
    expect(
      inferPropertyType({ title: "Apartamento 65m² no Taquaral" })
    ).toBe("apartment");
    expect(
      inferPropertyType({ title: "Kitnet mobiliada perto da Unicamp" })
    ).toBe("kitnet");
    expect(
      inferPropertyType({ title: "Studio compacto no Cambuí" })
    ).toBe("kitnet");
    expect(
      inferPropertyType({ title: "Casa com 3 quartos e quintal" })
    ).toBe("house");
    expect(
      inferPropertyType({ propertyType: "apartment", title: "Imóvel amplo" })
    ).toBe("apartment");
    // False-positive guards
    expect(
      inferPropertyType({ title: "Casa pronta, apto a financiar" })
    ).toBe("house");
    expect(
      inferPropertyType({ title: "Casa estilo loft com 3 quartos" })
    ).toBe("house");
    expect(
      inferPropertyType({ title: "Imóvel genérico sem tipo" })
    ).toBe("other");
  });
});
