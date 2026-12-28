/**
 * Tipos do contrato da API Food v1 do PDV. Fonte: o openapi.json que o próprio PDV serve
 * em /v1/openapi.json (cópia em docs/openapi.json). Campos em camelCase, datas RFC3339 em UTC,
 * dinheiro em reais (number).
 */

export type OrderType = 'mesa' | 'comanda';

// §4 Pareamento
export type PairingQr = { v: 1; centralId: string; host: string; port: number; code: string };
export type PairingRequest = { code: string; deviceName: string; channel: 'garcom' };
export type PairingResponse = { deviceToken: string; deviceId: string; centralId: string; centralPublicKey: string };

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

// §7 Login
export type Collaborator = { id: number; name: string };
/** GET /v1/collaborators: só os ativos, já em ordem de nome. Pode vir vazia. */
export type CollaboratorsResponse = { collaborators: Collaborator[] };
/** O collaboratorId é opcional na API, mas o app sempre manda. */
export type SessionRequest = { collaboratorId?: number; password: string };
export type SessionResponse = { sessionToken: string; collaborator: Collaborator };

// §8 Catálogo
export type CatalogCategories = {
  catalogVersion: string;
  total: number;
  topCount: number;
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
  price: number;
  groupName: string;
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

// §9 Mesas e pedidos
export type TableStatus = 'livre' | 'ocupada' | 'conta';
/** Uma mesa do salão. Livre: sem orderUuid, total, itemCount e openedAt. */
export type Table = {
  number: number;
  status: TableStatus;
  orderUuid?: string | null;
  total?: number | null;
  itemCount?: number | null;
  openedAt?: string | null;
};
export type TablesResponse = {
  tableCount: number;
  tables: Table[];
  /** O app só mostra a aba de mesas se ligada. */
  usesTables: boolean;
  /** O app só mostra a aba de comandas se ligada. */
  usesComandas: boolean;
  /** A comanda pode receber o número da mesa ("Mesa na comanda"). */
  comandaTableEnabled: boolean;
  serviceEnabled: boolean;
  servicePercent: number;
};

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
export type OrdersResponse = { revision: number; orders: OrderSummary[]; removed: string[] };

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

// §10 Lançamento
export type LaunchItem = {
  productId: number;
  quantity: number;
  note?: string;
  /** Por unidade do item: 2 lanches com 1 bacon = 2 bacons. */
  answers?: { questionId: number; answerId: number; quantity: number }[];
};
export type LaunchRequest = {
  type: OrderType;
  number: number;
  /** Mesa em que a comanda está. A API de 2026-12-23 ainda ignora: o app confere depois do envio. */
  tableNumber?: number;
  customerName?: string;
  items: LaunchItem[];
};
/** Valor do parâmetro `category` dos produtos: "Mais pedidos". */
export const TOP_CATEGORY = 'top';
export type ProductionStatus = 'printed' | 'partial' | 'failed' | 'skipped';
export type LaunchResponse = {
  order: Order;
  launchedItemUuids: string[];
  production: { status: ProductionStatus; warnings: string[] };
};

/** POST /v1/orders/{uuid}/bill. failed: o pedido já ficou em "conta", só a impressão falhou (ver message). */
export type BillResponse = { order: Order; print: { status: 'printed' | 'failed'; message: string | null } };

// §11 Tempo real
export type OrderChangedEvent = { uuid: string; type: OrderType; number: number; status: OrderStatus; revision: number };
export type CatalogChangedEvent = { catalogVersion: string };
export type ResyncEvent = { revision: number };

// Limites do contrato
export const LIMITS = {
  quantityMin: 1,
  quantityMax: 999,
  noteMax: 140,
  launchItemsMax: 50,
  perPageMax: 100,
} as const;
