import {
  request,
  uploadFile,
  uploadFiles,
  type ApiBasicResponse,
  type ApiDataResponse,
  type ApiPagedResponse
} from '../http'

export interface MarketShoe {
  shoeId?: number | string
  shoeName?: string
  brand?: string
  model?: string
  size?: string
  color?: string
  price?: number | string
  originalPrice?: number | string
  coverImg?: string
  images?: string
  condition?: string
  description?: string
  sellerId?: number | string
  status?: string
  viewCount?: number | string
  stock?: number | string
  createTime?: string
}

export interface MarketSellerInfo {
  userId?: number | string
  nickName?: string
  avatar?: string
  onSaleCount?: number | string
}

export interface MarketShoeReview {
  reviewId?: number | string
  tradeId?: number | string
  shoeId?: number | string
  userId?: number | string
  rating?: number | string
  content?: string
  images?: string
  userName?: string
  avatar?: string
  createTime?: string
}

export interface MarketShoeQuery {
  pageNum?: number
  pageSize?: number
  shoeName?: string
  brand?: string
  size?: string
  condition?: string
  sellerId?: number | string
  status?: string
}

export interface MarketShoeTradeTrendQuery {
  shoeId?: number | string
  brand?: string
  days?: number
}

export interface MarketShoeTradeTrendPoint {
  tradeDate?: string
  trade_date?: string
  avgPrice?: number | string
  avg_price?: number | string
  highPrice?: number | string
  high_price?: number | string
  lowPrice?: number | string
  low_price?: number | string
  tradeCount?: number | string
  trade_count?: number | string
}

export interface CreateMarketShoePayload {
  shoeName: string
  brand: string
  model?: string
  size: string
  color?: string
  price: string | number
  originalPrice?: string | number
  coverImg: string
  images: string
  condition: string
  description?: string
  stock?: number
  status?: string
}

export interface ToggleFavoriteResult {
  favorited?: boolean
}

export interface MarketShoeVerifyFeature {
  name?: string
  score?: number | string
}

export interface MarketShoeVerifyCandidateStyle {
  label?: string
  brand?: string
  styleName?: string
}

export interface MarketShoeVerifyResult {
  verdict?: string
  confidence?: number | string
  brand?: string
  series?: string
  model?: string
  styleName?: string
  colorway?: string
  styleCode?: string
  styleConfidence?: number | string
  matchedCatalog?: string
  styleSummary?: string
  authenticitySummary?: string
  referencePoints?: string[]
  observedHighlights?: string[]
  riskPoints?: string[]
  features?: MarketShoeVerifyFeature[]
  remark?: string
  imageCount?: number | string
  candidateStyles?: MarketShoeVerifyCandidateStyle[]
  referenceCatalogUsed?: boolean
  mock?: boolean
}

export interface AddMarketReviewPayload {
  tradeId: number | string
  shoeId: number | string
  rating: number
  content: string
  images?: string
}

export interface CommonUploadResponse extends ApiBasicResponse {
  url?: string
  fileName?: string
  newFileName?: string
  originalFilename?: string
}

export const listMarketShoes = (query: MarketShoeQuery) =>
  request<ApiPagedResponse<MarketShoe>, MarketShoeQuery>({
    url: '/market/shoe/list',
    method: 'GET',
    data: query
  })

export const getMarketShoe = (shoeId: number | string) =>
  request<ApiDataResponse<MarketShoe>>({
    url: `/market/shoe/${shoeId}`,
    method: 'GET'
  })

export const listShoeTradeTrend = (query: MarketShoeTradeTrendQuery) =>
  request<ApiDataResponse<MarketShoeTradeTrendPoint[]>, MarketShoeTradeTrendQuery>({
    url: '/market/shoe/trade/trend',
    method: 'GET',
    data: query
  })

export const createMarketShoe = (payload: CreateMarketShoePayload) =>
  request<ApiBasicResponse, CreateMarketShoePayload>({
    url: '/market/shoe',
    method: 'POST',
    data: payload
  })

export const toggleMarketShoeStatus = (
  shoeId: number | string,
  status: '0' | '1'
) =>
  request<ApiBasicResponse, { status: '0' | '1' }>({
    url: `/market/shoe/status/${shoeId}`,
    method: 'PUT',
    data: { status }
  })

export const getMarketSellerInfo = (sellerId: number | string) =>
  request<ApiDataResponse<MarketSellerInfo>>({
    url: `/market/shoe/seller/${sellerId}`,
    method: 'GET'
  })

export const toggleShoeFavorite = (shoeId: number | string) =>
  request<ApiDataResponse<ToggleFavoriteResult>>({
    url: `/market/shoe/favorite/${shoeId}`,
    method: 'POST'
  })

export const checkShoeFavorite = (shoeId: number | string) =>
  request<ApiDataResponse<ToggleFavoriteResult>>({
    url: `/market/shoe/favorite/check/${shoeId}`,
    method: 'GET'
  })

export const getShoeFavoriteCount = (shoeId: number | string) =>
  request<ApiDataResponse<number>>({
    url: `/market/shoe/favorite/count/${shoeId}`,
    method: 'GET'
  })

export const listFavoriteMarketShoes = () =>
  request<ApiDataResponse<MarketShoe[]>>({
    url: '/market/shoe/favorite/list',
    method: 'GET'
  })

export const listShoeReviews = (shoeId: number | string) =>
  request<ApiDataResponse<MarketShoeReview[]>>({
    url: `/market/shoe/review/list/${shoeId}`,
    method: 'GET'
  })

export const getShoeRating = (shoeId: number | string) =>
  request<ApiDataResponse<number>>({
    url: `/market/shoe/review/rating/${shoeId}`,
    method: 'GET'
  })

export const addShoeReview = (payload: AddMarketReviewPayload) =>
  request<ApiBasicResponse, AddMarketReviewPayload>({
    url: '/market/shoe/review',
    method: 'POST',
    data: payload
  })

export const uploadMarketShoeImage = (filePath: string) =>
  uploadFile<CommonUploadResponse>({
    url: '/common/upload',
    filePath,
    name: 'file'
  })

export const verifyMarketShoeImages = (filePaths: string[]) =>
  uploadFiles<ApiDataResponse<MarketShoeVerifyResult>>({
    url: '/market/shoe/verify',
    files: filePaths.map((filePath) => ({
      filePath,
      // 后端声明为 @RequestParam("file") / @RequestParam("files")，多图时必须统一走 files。
      name: filePaths.length > 1 ? 'files' : 'file'
    }))
  })
