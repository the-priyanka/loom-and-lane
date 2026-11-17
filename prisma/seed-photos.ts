// Unsplash photos per product slug. First URL is the main photo.
const u = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&q=80`;

export const PHOTOS: Record<string, string[]> = {
  "oxford-shirt": [u("1598032895397-b9472444bf93"), u("1598032895455-526c9e347a87"), u("1617117475026-2eb3e68b63cf")],
  "linen-shirt": [u("1713881587420-113c1c43e28a")],
  "crew-tee": [u("1581655353564-df123a1eb820"), u("1620799139507-2a76f79a2f4d"), u("1618354691438-25bc04584c23")],
  "denim-jacket": [u("1611312449408-fcece27cdbb7"), u("1555583743-991174c11425"), u("1543076447-215ad9ba6923")],
  "chino-trousers": [u("1473966968600-fa801b869a1a")],
  "hoodie": [u("1556821840-3a63f95609a7")],
  "wrap-dress": [u("1630769265901-9c131a95678b"), u("1576019855624-44a5251606cb"), u("1694452242667-c7a9e276fc3f")],
  "summer-dress": [u("1609695813802-3c443be34359")],
  "knit-sweater": [u("1773747310662-e7cc9e681226")],
  "high-waist-jeans": [u("1475178626620-a4d074967452")],
  "satin-blouse": [u("1704775983658-2773a9c0cce2")],
  "trench-coat": [u("1676716105765-e19fe6a01851")],
  "everyday-tote": [u("1544816155-12df9643f363")],
  "trucker-cap": [u("1588850561407-ed78c282e89b")],
  "wool-scarf": [u("1609803384069-19f3e5a70e75")],
  "leather-belt": [u("1624222247344-550fb60583dc"), u("1664286074176-5206ee5dc878")],
};
