export type GeoZone = "capital" | "yeongnam" | "honam" | "rest";

export interface RegionGeo {
  regionId: string;
  nameKo: string;
  sido: string;
  lat: number;
  lng: number;
  nx: number;
  ny: number;
  lawdCd: string;
  areaCode: string;
  sigunguCode: string;
  zone: GeoZone;
  aliases: string[];
}

/** GenRank 84개 지역 중 지오게서에 쓰는 대표 동네. */
export const GEO_REGIONS: RegionGeo[] = [
  { regionId: "seoul-gangnam", nameKo: "강남구", sido: "서울특별시", lat: 37.5172, lng: 127.0473, nx: 61, ny: 126, lawdCd: "11680", areaCode: "1", sigunguCode: "1", zone: "capital", aliases: ["강남", "역삼", "삼성동"] },
  { regionId: "seoul-seongdong", nameKo: "성동구", sido: "서울특별시", lat: 37.5446, lng: 127.0559, nx: 61, ny: 126, lawdCd: "11200", areaCode: "1", sigunguCode: "4", zone: "capital", aliases: ["성수", "성동", "성수동"] },
  { regionId: "seoul-mapo", nameKo: "마포구", sido: "서울특별시", lat: 37.5663, lng: 126.9019, nx: 59, ny: 127, lawdCd: "11440", areaCode: "1", sigunguCode: "13", zone: "capital", aliases: ["마포", "홍대", "합정"] },
  { regionId: "seoul-jongno", nameKo: "종로구", sido: "서울특별시", lat: 37.5735, lng: 126.9788, nx: 60, ny: 127, lawdCd: "11110", areaCode: "1", sigunguCode: "23", zone: "capital", aliases: ["종로", "광화문"] },
  { regionId: "seoul-songpa", nameKo: "송파구", sido: "서울특별시", lat: 37.5145, lng: 127.1059, nx: 62, ny: 126, lawdCd: "11710", areaCode: "1", sigunguCode: "18", zone: "capital", aliases: ["송파", "잠실"] },
  { regionId: "incheon-songdo", nameKo: "연수구", sido: "인천광역시", lat: 37.3827, lng: 126.656, nx: 54, ny: 123, lawdCd: "28185", areaCode: "2", sigunguCode: "8", zone: "capital", aliases: ["연수", "송도"] },
  { regionId: "incheon-bupyeong", nameKo: "부평구", sido: "인천광역시", lat: 37.507, lng: 126.7218, nx: 55, ny: 125, lawdCd: "28237", areaCode: "2", sigunguCode: "6", zone: "capital", aliases: ["부평"] },
  { regionId: "gg-suwon", nameKo: "수원시", sido: "경기도", lat: 37.2636, lng: 127.0286, nx: 61, ny: 120, lawdCd: "41115", areaCode: "31", sigunguCode: "13", zone: "capital", aliases: ["수원"] },
  { regionId: "gg-bundang", nameKo: "성남시 분당구", sido: "경기도", lat: 37.3827, lng: 127.1189, nx: 62, ny: 123, lawdCd: "41135", areaCode: "31", sigunguCode: "12", zone: "capital", aliases: ["분당", "성남"] },
  { regionId: "gg-ilsan", nameKo: "고양시", sido: "경기도", lat: 37.6584, lng: 126.832, nx: 57, ny: 129, lawdCd: "41285", areaCode: "31", sigunguCode: "2", zone: "capital", aliases: ["고양", "일산"] },
  { regionId: "gg-yongin", nameKo: "용인시", sido: "경기도", lat: 37.2411, lng: 127.1776, nx: 63, ny: 120, lawdCd: "41465", areaCode: "31", sigunguCode: "23", zone: "capital", aliases: ["용인"] },
  { regionId: "busan-seomyeon", nameKo: "부산진구", sido: "부산광역시", lat: 35.1578, lng: 129.0594, nx: 98, ny: 75, lawdCd: "26230", areaCode: "6", sigunguCode: "7", zone: "yeongnam", aliases: ["부산진", "서면"] },
  { regionId: "busan-haeundae", nameKo: "해운대구", sido: "부산광역시", lat: 35.1631, lng: 129.1635, nx: 99, ny: 75, lawdCd: "26350", areaCode: "6", sigunguCode: "16", zone: "yeongnam", aliases: ["해운대"] },
  { regionId: "daegu-suseong", nameKo: "수성구", sido: "대구광역시", lat: 35.8581, lng: 128.6306, nx: 89, ny: 90, lawdCd: "27260", areaCode: "4", sigunguCode: "7", zone: "yeongnam", aliases: ["수성"] },
  { regionId: "daegu", nameKo: "대구광역시", sido: "대구광역시", lat: 35.8694, lng: 128.5956, nx: 89, ny: 90, lawdCd: "27110", areaCode: "4", sigunguCode: "1", zone: "yeongnam", aliases: ["대구", "동성로", "중구"] },
  { regionId: "ulsan", nameKo: "울산광역시", sido: "울산광역시", lat: 35.5384, lng: 129.3114, nx: 102, ny: 84, lawdCd: "31140", areaCode: "7", sigunguCode: "2", zone: "yeongnam", aliases: ["울산"] },
  { regionId: "changwon", nameKo: "창원시", sido: "경상남도", lat: 35.228, lng: 128.6811, nx: 91, ny: 77, lawdCd: "48123", areaCode: "36", sigunguCode: "16", zone: "yeongnam", aliases: ["창원"] },
  { regionId: "pohang", nameKo: "포항시", sido: "경상북도", lat: 36.019, lng: 129.3435, nx: 102, ny: 94, lawdCd: "47111", areaCode: "35", sigunguCode: "23", zone: "yeongnam", aliases: ["포항"] },
  { regionId: "gwangju-sangmu", nameKo: "서구", sido: "광주광역시", lat: 35.152, lng: 126.8514, nx: 58, ny: 74, lawdCd: "29140", areaCode: "5", sigunguCode: "5", zone: "honam", aliases: ["상무", "광주"] },
  { regionId: "jeonju", nameKo: "전주시", sido: "전북특별자치도", lat: 35.8242, lng: 127.148, nx: 63, ny: 89, lawdCd: "52111", areaCode: "37", sigunguCode: "12", zone: "honam", aliases: ["전주"] },
  { regionId: "yeosu", nameKo: "여수시", sido: "전라남도", lat: 34.7604, lng: 127.6622, nx: 73, ny: 66, lawdCd: "46130", areaCode: "38", sigunguCode: "13", zone: "honam", aliases: ["여수"] },
  { regionId: "mokpo", nameKo: "목포시", sido: "전라남도", lat: 34.8118, lng: 126.3922, nx: 50, ny: 67, lawdCd: "46110", areaCode: "38", sigunguCode: "8", zone: "honam", aliases: ["목포"] },
  { regionId: "daejeon-dunsan", nameKo: "서구", sido: "대전광역시", lat: 36.3504, lng: 127.3845, nx: 67, ny: 100, lawdCd: "30170", areaCode: "3", sigunguCode: "3", zone: "rest", aliases: ["둔산", "대전"] },
  { regionId: "sejong", nameKo: "세종특별자치시", sido: "세종특별자치시", lat: 36.48, lng: 127.289, nx: 66, ny: 103, lawdCd: "36110", areaCode: "8", sigunguCode: "1", zone: "rest", aliases: ["세종"] },
  { regionId: "cheongju", nameKo: "청주시", sido: "충청북도", lat: 36.6424, lng: 127.489, nx: 69, ny: 107, lawdCd: "43113", areaCode: "33", sigunguCode: "10", zone: "rest", aliases: ["청주"] },
  { regionId: "cheonan", nameKo: "천안시", sido: "충청남도", lat: 36.8151, lng: 127.1139, nx: 62, ny: 110, lawdCd: "44133", areaCode: "34", sigunguCode: "12", zone: "rest", aliases: ["천안"] },
  { regionId: "chuncheon", nameKo: "춘천시", sido: "강원특별자치도", lat: 37.8813, lng: 127.7298, nx: 73, ny: 134, lawdCd: "51110", areaCode: "32", sigunguCode: "13", zone: "rest", aliases: ["춘천"] },
  { regionId: "gangneung", nameKo: "강릉시", sido: "강원특별자치도", lat: 37.7519, lng: 128.8761, nx: 92, ny: 132, lawdCd: "51150", areaCode: "32", sigunguCode: "1", zone: "rest", aliases: ["강릉"] },
  { regionId: "wonju", nameKo: "원주시", sido: "강원특별자치도", lat: 37.3422, lng: 127.9202, nx: 76, ny: 122, lawdCd: "51130", areaCode: "32", sigunguCode: "9", zone: "rest", aliases: ["원주"] },
  { regionId: "jeju", nameKo: "제주특별자치도", sido: "제주특별자치도", lat: 33.4996, lng: 126.5312, nx: 53, ny: 38, lawdCd: "50110", areaCode: "39", sigunguCode: "1", zone: "rest", aliases: ["제주"] },
];

export function geoById(regionId: string): RegionGeo | undefined {
  return GEO_REGIONS.find((row) => row.regionId === regionId);
}

export function maskRegionText(text: string, region: RegionGeo): string {
  const tokens = [region.nameKo, region.sido, ...region.aliases]
    .map((item) => item.trim())
    .filter((item) => item.length >= 2)
    .sort((a, b) => b.length - a.length);
  let out = text;
  for (const token of tokens) {
    if (!token) continue;
    out = out.split(token).join("OO");
  }
  return out;
}

export function publicPins() {
  return GEO_REGIONS.map((row) => ({
    regionId: row.regionId,
    nameKo: row.nameKo,
    sido: row.sido,
    lat: row.lat,
    lng: row.lng,
    zone: row.zone,
  }));
}

export type GeoPin = ReturnType<typeof publicPins>[number];
