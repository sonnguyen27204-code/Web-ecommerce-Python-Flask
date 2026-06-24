/**
 * Mỗi danh mục có background / hero / watermark riêng khi vào trang category.
 * Thời trang: phong cách bạc – đen – editorial (streetwear).
 */
export const categoryThemes = {
  'thoi-trang-nam': {
    pageClass: 'cat-theme-techwear',
    heroImage: '/hero-thoi-trang-nam.png',
    watermark: '',
    watermarkSub: '',
    heroHeight: 'min(64vh, 600px)',
    hideWatermark: true,
  },
  'thoi-trang-nu': {
    pageClass: 'cat-theme-fashion',
    heroImage: null,
    watermark: '2026 FASHION COLLECTION',
    watermarkSub: 'Discover the latest trends in fashion',
    heroHeight: 'min(52vh, 420px)',
  },
  smartphone: {
    pageClass: 'cat-theme-phone',
    heroImage:
      'https://images.unsplash.com/photo-1558171813-4c088753af8f?w=1600&h=520&fit=crop&q=80',
    watermark: 'SMARTPHONE',
    watermarkSub: 'CÔNG NGHỆ',
    heroHeight: 'min(44vh, 380px)',
  },
  laptop: {
    pageClass: 'cat-theme-laptop',
    heroImage:
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=1600&h=520&fit=crop&q=80',
    watermark: 'LAPTOP',
    watermarkSub: 'HIỆU NĂNG',
    heroHeight: 'min(44vh, 380px)',
  },
  tablet: {
    pageClass: 'cat-theme-tablet',
    heroImage:
      'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=1600&h=520&fit=crop&q=80',
    watermark: 'TABLET',
    watermarkSub: 'LINH HOẠT',
    heroHeight: 'min(44vh, 380px)',
  },
  'tai-nghe': {
    pageClass: 'cat-theme-audio',
    heroImage:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1600&h=520&fit=crop&q=80',
    watermark: 'ÂM THANH',
    watermarkSub: 'IMMERSIVE',
    heroHeight: 'min(44vh, 380px)',
  },
  'phu-kien': {
    pageClass: 'cat-theme-accessory',
    heroImage:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1600&h=520&fit=crop&q=80',
    watermark: 'PHỤ KIỆN',
    watermarkSub: 'HOÀN THIỆN',
    heroHeight: 'min(44vh, 380px)',
  },
  gaming: {
    pageClass: 'cat-theme-gaming',
    heroImage:
      'https://images.unsplash.com/photo-1592478411213-6153e4ebc07d?w=1600&h=520&fit=crop&q=80',
    watermark: 'GAMING',
    watermarkSub: 'LEVEL UP',
    heroHeight: 'min(44vh, 380px)',
  },
  'giay-dep': {
    pageClass: 'cat-theme-shoes',
    heroImage:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1600&h=520&fit=crop&q=80',
    watermark: 'GIÀY DÉP',
    watermarkSub: 'STREET',
    heroHeight: 'min(48vh, 400px)',
  },
  'tui-xach': {
    pageClass: 'cat-theme-bags',
    heroImage:
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=1600&h=520&fit=crop&q=80',
    watermark: 'TÚI XÁCH',
    watermarkSub: 'ESSENTIAL',
    heroHeight: 'min(48vh, 400px)',
  },
}

export const defaultCategoryTheme = {
  pageClass: 'cat-theme-default',
  heroImage:
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600&h=520&fit=crop&q=80',
  watermark: 'SHOPHUB',
  watermarkSub: 'TẤT CẢ',
  heroHeight: 'min(40vh, 360px)',
  hideWatermark: false,
}

export function getCategoryTheme(slug) {
  if (!slug) return defaultCategoryTheme
  return categoryThemes[slug] || defaultCategoryTheme
}
