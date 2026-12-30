/**
 * Tipos do contrato da API Food v1 do PDV. Fonte: o openapi.json que o próprio PDV serve
 * em /v1/openapi.json (cópia em docs/openapi.json) e o guia do tablet (docs/guia-tablet.md). Campos em camelCase, datas RFC3339 em UTC,
 * dinheiro em reais (number).
 */

export type OrderType = 'mesa' | 'comanda';

// §4 Pareamento
export type PairingQr = { v: 1; centralId: string; host: string; port: number; code: string };
export type PairingRequest = { code: string; deviceName: string; channel: 'tablet'; tableNumber: number };
export type PairingResponse = {
  deviceToken: string;
  deviceId: string;
  centralId: string;
  centralPublicKey: string;
  tableNumber: number;
  /** Hash Argon2id (PHC) da senha da Inovar. Só vem aqui. */
  supportPasswordHash: string;
};

// §5 Conferência
export type HealthResponse = {
  status: 'ok';
  apiVersion: number;
  centralId: string;
  /** Só vem quando a chamada traz ?challenge= */
  signature?: string;
  storeName: string;
  foodEnabled: boolean;
};

export type Collaborator = { id: number; name: string };

// §8 Catálogo
export type CatalogCategories = {
  catalogVersion: string;
  total: number;
  topCount: number;
  /** Produtos em promoção hoje. Reasy antigo não manda. */
  promoCount?: number;
  /** imageGroupId: id da foto do grupo; null = sem foto; ausente num Reasy ainda não atualizado. */
  groups: { name: string; count: number; imageGroupId?: number | null }[];
};
/** price: quanto cada unidade soma no item (0 não cobra). maxQuantity: até quantas unidades desta resposta. */
export type CatalogAnswer = { id: number; description: string; price: number; maxQuantity: number };
/** min e max contam unidades (2 bacons = 2). max = 1 é escolha única. Opcional pode ficar vazia; o min só vale se algo foi escolhido. */
export type CatalogQuestion = {
  id: number;
  description: string;
  required: boolean;
  min: number;
  max: number;
  answers: CatalogAnswer[];
};
export type CatalogProduct = {
  id: number;
  name: string;
  /** O que vale hoje, já com a promoção. */
  price: number;
  /** Preço de antes da promoção; null = sem promoção. Reasy antigo não manda. */
  originalPrice?: number | null;
  groupName: string;
  /** Observação do cadastro do produto, usada como descrição. Reasy antigo não manda. */
  observation?: string | null;
  /** Novidade. Reasy antigo não manda. */
  isNew?: boolean;
  /** Produto a oferecer quando este entra no pedido; null = nenhum. Reasy antigo não manda. */
  suggestedProductId?: number | null;
  /** Já na ordem de exibição; [] = nada a perguntar. Reasy antigo não manda. */
  questions?: CatalogQuestion[];
};
/** Resposta escolhida, por unidade do item. É assim no carrinho e no que o PDV devolve no pedido. */
export type ItemAnswer = {
  questionId: number;
  question: string;
  answerId: number;
  description: string;
  quantity: number;
  price: number;
};
export type Paged<T> = { data: T[]; page: number; perPage: number; total: number; totalPages: number };
export type CatalogProducts = Paged<CatalogProduct> & { catalogVersion: string };
/**
 * GET /v1/catalog/products/{id}/image. ready: a foto veio (base64 puro, sem o prefixo data:);
 * pending: o Reasy ainda está baixando (pedir de novo em alguns segundos); none: sem foto agora.
 */
export type CatalogImageStatus = 'ready' | 'pending' | 'none';
export type CatalogImage = {
  status: CatalogImageStatus;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | null;
  base64: string | null;
};
export type ProductImage = CatalogImage & { productId: number };
/** Foto do grupo (GET /v1/catalog/groups/{imageGroupId}/image): mesmas regras da foto do produto. */
export type GroupImage = CatalogImage & { groupId: number };

// Pedidos
export type OrderStatus = 'aberta' | 'conta' | 'finalizada' | 'cancelada';
export type OrderSummary = {
  uuid: string;
  type: OrderType;
  number: number;
  status: OrderStatus;
  customerName: string;
  total: number;
  itemCount: number;
  openedAt: string;
  updatedRevision: number;
  /** `painel` | `garcom` */
  source: string;
  /** Comanda: mesa informada nela. Não ocupa a mesa. */
  tableNumber?: number | null;
};
export type OrderItem = {
  uuid: string;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  /** Menor que quantity: parte do item ainda não saiu na cozinha. */
  sentQuantity: number;
  total: number;
  note: string;
  /** Some quando o item foi lançado no caixa sem colaborador identificado. */
  launchedBy?: Collaborator | null;
  source: string;
  /** Veio por transferência, ex. "Comanda 3". */
  transferredFrom?: string | null;
  transferredByName?: string | null;
  /** Quando foi lançado (RFC3339 UTC). Item somado na mesma linha ou transferido mantém o primeiro horário. Reasy antigo não manda. */
  launchedAt?: string | null;
  /** unitPrice e total já incluem os adicionais. Reasy antigo não manda. */
  answers?: ItemAnswer[] | null;
};
/** Cancelado no caixa, enviado à cozinha ou não. Só informa: valores e itemCount do pedido já vêm sem ele. */
export type CancelledItem = {
  /** Do cancelamento, não do item: cancelar 1 de 3 deixa o item com 2 e cria este com 1. */
  uuid: string;
  productId: number;
  productName: string;
  quantity: number;
  /** Ausente em cancelamento antigo. */
  unitPrice?: number | null;
  note: string;
  reason: string;
  answers?: ItemAnswer[] | null;
  cancelledByName?: string | null;
  /** RFC3339 UTC. */
  cancelledAt: string;
};
export type Order = Omit<OrderSummary, 'total'> & {
  subtotal: number;
  discountValue: number;
  serviceValue: number;
  /** Percentual do serviço deste atendimento; vale só com serviceValue > 0. */
  servicePercent: number;
  surcharge: number;
  total: number;
  /** Pode vir vazio com o pedido aberto: tudo foi cancelado, e a mesa ou comanda segue ocupada. */
  items: OrderItem[];
  /** Reasy antigo não manda. */
  cancelledItems?: CancelledItem[];
};

export type SessionRequest = { collaboratorId?: number; password: string };
export type SessionResponse = { sessionToken: string; collaborator: Collaborator };

/** GET /v1/device: como este tablet recebe pedidos (docs/comanda-api.md). Reasy antigo não tem. */
export type DeviceInfo = {
  tableNumber: number;
  /** null: a loja não aceita pedido pelo tablet. */
  orderMode: 'mesa' | 'comanda' | null;
  foodEnabled: boolean;
};

/** GET /v1/device/order. null: mesa (ou comanda) sem pedido em andamento. */
export type DeviceOrderResponse = { tableNumber: number; order: Order | null };

// Lançamento
export type LaunchItem = {
  productId: number;
  quantity: number;
  note?: string;
  /** Por unidade do item: 2 lanches com 1 bacon = 2 bacons. */
  answers?: { questionId: number; answerId: number; quantity: number }[];
};
/**
 * POST /v1/device/order/launch. Sem comandaNumber, vai para a mesa cadastrada no aparelho; com ele, vai para a comanda,
 * e o PDV anota nela a mesa do aparelho.
 */
export type LaunchRequest = { items: LaunchItem[]; comandaNumber?: number };
/** Item que não imprimiu e por isso ficou fora do pedido. */
export type NotLaunchedItem = {
  productId: number;
  productName: string;
  quantity: number;
  note?: string | null;
  answers?: { questionId: number; answerId: number; quantity: number }[] | null;
  /** Fala de impressora: é para a equipe, não mostre ao cliente. */
  reason?: string | null;
};
export type LaunchResponse = {
  order: Order;
  /** Decide o que continua no pedido em montagem. [] = entrou tudo; Reasy antigo não manda. */
  notLaunched?: NotLaunchedItem[] | null;
};

/** Id de uma imagem de GET /v1/device/images/{id}: muda quando a imagem muda. */
export type DeviceImageId = number | string;
/** weekday: 0 (domingo) a 6 (sábado). endTime menor que startTime termina no dia seguinte. */
export type OpeningHour = { weekday: number; startTime: string; endTime: string };
export type Banner = {
  id: number | string;
  description: string;
  imageId: DeviceImageId | null;
  /** null: o toque não abre nada. available false: produto ou grupo que saiu do cardápio. */
  target: { type: 'product' | 'group'; productId?: number | null; groupName?: string | null; available: boolean } | null;
};
/** maxQuantity null: sem limite. */
export type WaiterOption = { id: number; name: string; hasQuantity: boolean; maxQuantity: number | null };
/**
 * Categoria do menu, na ordem do cadastro. Junta grupos do cardápio, pelo nome. `id` pode ser nulo na padrão. `icon` é o nome no
 * Lucide.
 */
export type MenuCategory = { id: number | null; isDefault: boolean; name: string; icon: string; groups: string[] };
/** GET /v1/device/settings: o que o restaurante cadastra no ERP. Reasy antigo não tem. */
export type DeviceSettings = {
  logoImageId: DeviceImageId | null;
  /** password null: rede sem senha. */
  wifi: { name: string; password: string | null } | null;
  openingHours: OpeningHour[];
  banners: Banner[];
  waiterOptions: WaiterOption[];
  /** [] = sem categorias: os grupos aparecem direto. */
  categories: MenuCategory[];
};

/** Motivos fixos de POST /v1/device/waiter-call. */
export type WaiterCallReason = 'chamar_garcom' | 'pedir_conta' | 'limpar_mesa';
/** Um motivo fixo ou uma opção do restaurante, nunca os dois. quantity só quando a opção tem quantidade. */
export type WaiterCall = { reason: WaiterCallReason } | { optionId: number; quantity?: number };

// Limites do contrato
export const LIMITS = {
  quantityMin: 1,
  quantityMax: 999,
  noteMax: 140,
  launchItemsMax: 50,
  perPageMax: 100,
} as const;
