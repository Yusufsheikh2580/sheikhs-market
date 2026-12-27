import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/utils';
import { sanitizeSearchQuery } from '@/lib/security';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_HERO_SLIDES,
  DEFAULT_PRODUCTS,
  DEFAULT_PROMO_BANNER,
  DEFAULT_SEO_SETTINGS,
  DEFAULT_SHIPPING_METHODS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_SOCIAL_POSTS,
  DEFAULT_TESTIMONIALS,
} from '@/lib/defaults';
import type {
  Category,
  HeroSlide,
  PageSeo,
  Product,
  PromoBanner,
  Review,
  SeoSettings,
  ShippingMethod,
  SiteSettings,
  SocialPost,
  Testimonial,
} from '@/types';

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured()) return DEFAULT_SITE_SETTINGS;
  try {
    const supabase = createServerSupabaseClient();
    const { data } = await supabase.from('site_settings').select('*').limit(1).maybeSingle();
    return (data as SiteSettings) || DEFAULT_SITE_SETTINGS;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getSeoSettings(): Promise<SeoSettings> {
  if (!isSupabaseConfigured()) return DEFAULT_SEO_SETTINGS;
  try {
    const supabase = createServerSupabaseClient();
    const { data } = await supabase.from('seo_settings').select('*').limit(1).maybeSingle();
    return (data as SeoSettings) || DEFAULT_SEO_SETTINGS;
  } catch {
    return DEFAULT_SEO_SETTINGS;
  }
}

export async function getPageSeo(slug: string): Promise<PageSeo | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createServerSupabaseClient();
    const { data } = await supabase
      .from('page_seo')
      .select('*')
      .eq('page_slug', slug)
      .maybeSingle();
    return (data as PageSeo) || null;
  } catch {
    return null;
  }
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  if (!isSupabaseConfigured()) return DEFAULT_HERO_SLIDES;
  try {
    const supabase = createServerSupabaseClient();
    const { data } = await supabase
      .from('hero_slides')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    return data && data.length > 0 ? (data as HeroSlide[]) : DEFAULT_HERO_SLIDES;
  } catch {
    return DEFAULT_HERO_SLIDES;
  }
}
export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return DEFAULT_CATEGORIES;

  try {
    const supabase = createServerSupabaseClient();

    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return DEFAULT_CATEGORIES;
    }

    return data as Category[];
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export async function getProducts(options?: {
  limit?: number;
  sort?: 'newest' | 'bestselling' | 'price-asc' | 'price-desc' | 'rating';
  categorySlug?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly?: boolean;
}): Promise<Product[]> {
  const getDefaultProducts = () => {
    let list = [...DEFAULT_PRODUCTS];

    if (options?.categorySlug) {
      list = list.filter((p) => p.category?.slug === options.categorySlug);
    }

    if (options?.search) {
      const q = options.search.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.short_description || '').toLowerCase().includes(q) ||
          p.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (options?.minPrice !== undefined) {
      list = list.filter((p) => (p.sale_price ?? p.price) >= options.minPrice!);
    }

    if (options?.maxPrice !== undefined) {
      list = list.filter((p) => (p.sale_price ?? p.price) <= options.maxPrice!);
    }

    if (options?.minRating !== undefined) {
      list = list.filter((p) => p.rating_avg >= options.minRating!);
    }

    if (options?.inStockOnly) {
      list = list.filter((p) => p.stock_quantity > 0);
    }

    switch (options?.sort) {
      case 'bestselling':
        list.sort((a, b) => b.total_sold - a.total_sold);
        break;
      case 'price-asc':
        list.sort((a, b) => (a.sale_price ?? a.price) - (b.sale_price ?? b.price));
        break;
      case 'price-desc':
        list.sort((a, b) => (b.sale_price ?? b.price) - (a.sale_price ?? a.price));
        break;
      case 'rating':
        list.sort((a, b) => b.rating_avg - a.rating_avg);
        break;
      default:
        list.sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        );
    }

    return options?.limit ? list.slice(0, options.limit) : list;
  };

  if (!isSupabaseConfigured()) {
    return getDefaultProducts();
  }

  try {
    const supabase = createServerSupabaseClient();

    let query = supabase
      .from('products')
      .select('*, category:categories(*), images:product_images(*)')
      .eq('status', 'active');

    if (options?.categorySlug) {
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', options.categorySlug)
        .maybeSingle();

      if (!cat?.id) return getDefaultProducts();
      query = query.eq('category_id', cat.id);
    }

    if (options?.search) {
      const q = sanitizeSearchQuery(options.search);
      if (q) {
        query = query.or(
          `title.ilike.%${q}%,short_description.ilike.%${q}%,description.ilike.%${q}%`
        );
      }
    }

    if (options?.minPrice !== undefined) {
      query = query.gte('price', options.minPrice);
    }

    if (options?.maxPrice !== undefined) {
      query = query.lte('price', options.maxPrice);
    }

    if (options?.minRating !== undefined) {
      query = query.gte('rating_avg', options.minRating);
    }

    if (options?.inStockOnly) {
      query = query.gt('stock_quantity', 0);
    }

    switch (options?.sort) {
      case 'bestselling':
        query = query.order('total_sold', { ascending: false });
        break;
      case 'price-asc':
        query = query.order('price', { ascending: true });
        break;
      case 'price-desc':
        query = query.order('price', { ascending: false });
        break;
      case 'rating':
        query = query.order('rating_avg', { ascending: false });
        break;
      default:
        query = query.order('created_at', { ascending: false });
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return getDefaultProducts();
    }

    const products = data as Product[];

    return products.map((p) => ({
      ...p,
      images: (p.images || []).sort(
        (a, b) => a.sort_order - b.sort_order
      ),
    }));
  } catch {
    return getDefaultProducts();
  }
}



export async function getProductBySlug(slug: string): Promise<{
  product: Product | null;
  reviews: Review[];
  related: Product[];
}> {
  const getDefaultProduct = () => {
    const product = DEFAULT_PRODUCTS.find((p) => p.slug === slug) || null;

    const related = DEFAULT_PRODUCTS
      .filter((p) => p.slug !== slug)
      .slice(0, 4);

    const reviews: Review[] = product
      ? [
          {
            id: 'rev-1',
            product_id: product.id,
            user_id: null,
            author_name: 'Siddharth M.',
            rating: 5,
            title: 'Thoughtful proportions and material weight',
            body: 'Arrived beautifully wrapped with zero plastic. The finish feels even more refined in person than in photographs.',
            is_verified: true,
            created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
          },
          {
            id: 'rev-2',
            product_id: product.id,
            user_id: null,
            author_name: 'Meera K.',
            rating: 5,
            title: 'Quiet staple',
            body: 'Exactly the restrained aesthetic I was looking for. Will certainly return for seasonal releases.',
            is_verified: true,
            created_at: new Date(Date.now() - 12 * 86400000).toISOString(),
          },
        ]
      : [];

    return { product, reviews, related };
  };

  if (!isSupabaseConfigured()) {
    return getDefaultProduct();
  }

  try {
    const supabase = createServerSupabaseClient();

    const { data, error } = await supabase
      .from('products')
      .select(
        '*, category:categories(*), images:product_images(*), options:product_options(*, values:product_option_values(*)), variants:product_variants(*)'
      )
      .eq('slug', slug)
      .maybeSingle();

    if (error || !data) {
      return getDefaultProduct();
    }

    const product = data as Product;

    product.images = (product.images || []).sort(
      (a, b) => a.sort_order - b.sort_order
    );

    const [{ data: reviewsData }, { data: relatedData }] = await Promise.all([
      supabase
        .from('reviews')
        .select('*')
        .eq('product_id', product.id)
        .order('created_at', { ascending: false }),

      supabase
        .from('products')
        .select('*, category:categories(*), images:product_images(*)')
        .eq('status', 'active')
        .neq('id', product.id)
        .limit(4),
    ]);

    return {
      product,
      reviews: (reviewsData || []) as Review[],
      related: ((relatedData || []) as Product[]).map((p) => ({
        ...p,
        images: (p.images || []).sort(
          (a, b) => a.sort_order - b.sort_order
        ),
      })),
    };
  } catch {
    return getDefaultProduct();
  }
}


export async function getPromoBanner(): Promise<PromoBanner | null> {
  if (!isSupabaseConfigured()) return DEFAULT_PROMO_BANNER;
  try {
    const supabase = createServerSupabaseClient();
    const { data } = await supabase
      .from('promo_banners')
      .select('*')
      .eq('is_active', true)
      .limit(1)
      .maybeSingle();
    return (data as PromoBanner) || null;
  } catch {
    return DEFAULT_PROMO_BANNER;
  }
}

export async function getTestimonials(): Promise<Testimonial[]> {
  if (!isSupabaseConfigured()) return DEFAULT_TESTIMONIALS;
  try {
    const supabase = createServerSupabaseClient();
    const { data } = await supabase
      .from('testimonials')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    return data && data.length > 0 ? (data as Testimonial[]) : DEFAULT_TESTIMONIALS;
  } catch {
    return DEFAULT_TESTIMONIALS;
  }
}

export async function getSocialPosts(): Promise<SocialPost[]> {
  if (!isSupabaseConfigured()) return DEFAULT_SOCIAL_POSTS;
  try {
    const supabase = createServerSupabaseClient();
    const { data } = await supabase
      .from('social_posts')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    return data && data.length > 0 ? (data as SocialPost[]) : DEFAULT_SOCIAL_POSTS;
  } catch {
    return DEFAULT_SOCIAL_POSTS;
  }
}

export async function getShippingMethods(): Promise<ShippingMethod[]> {
  if (!isSupabaseConfigured()) return DEFAULT_SHIPPING_METHODS;
  try {
    const supabase = createServerSupabaseClient();
    const { data } = await supabase
      .from('shipping_methods')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    return data && data.length > 0 ? (data as ShippingMethod[]) : DEFAULT_SHIPPING_METHODS;
  } catch {
    return DEFAULT_SHIPPING_METHODS;
  }
}
