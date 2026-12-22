// lib/sanity/queries.ts
import { client } from '../sanity';

const destinationFields = `
    _id,
    name,
    country,
    slug,
    description,
    intro,
    about,
    whyMuslimsLoveIt,
    halalFoodInfo,
    halalFoodItems,
    prayerFacilities,
    mosqueItems,
    marketItems,
    nearbyPlaces[]{ name, description, distance, mapsUrl, destination->{ slug } },
    bestTimeToVisit,
    travelTips,
    quickFacts,
    conclusion,
    muslimFriendlyScore,
    ratings,
    affiliateProducts[]{
      _type == "reference" => @->{
        _id,
        productName,
        emoji,
        description,
        "amazonUrl": coalesce(amazonUrlAE, amazonUrlUS, amazonUrlUK, "#"),
        "priceRange": priceRangeAE,
        image{ asset->{ url } }
      },
      _type != "reference" => {
        emoji,
        label,
        productName,
        description,
        verdict,
        amazonUrl,
        priceRange,
        image{ asset->{ url } }
      }
    },
    bookingComUrl,
    "iataCode": iataCode,
    region,
    metaTitle,
    metaDescription,
    metaKeywords,
    canonicalUrl,
    details,
    isFeatured,
    image{ asset->{ url } },
    seoImage{ asset->{ url } },
    nearbyDestinations[]->{
      _id, name, country, slug
    }
`;

export async function getDestinationBySlug(slug: string) {
  const query = `*[_type == "destination" && slug.current == $slug][0]{${destinationFields}}`;
  return await client.fetch(query, { slug });
}

export async function getAllDestinations() {
  const query = `*[_type == "destination"] | order(name asc){${destinationFields}}`;
  return await client.fetch(query);
}

export async function getFeaturedDestinations() {
  const query = `*[_type == "destination" && isFeatured == true]{
    _id, name, country, slug, description, intro,
    muslimFriendlyScore, region, isFeatured,
    image{ asset->{ url } }
  }`;
  return await client.fetch(query);
}

export async function getHomepageData() {
  const query = `*[_type == "homepage"][0]{
    title, subtitle, description, aboutSection,
    metaTitle, metaDescription, metaKeywords, canonicalUrl,
    statsBar,
    emailCaptureTitle, emailCaptureDescription, emailCapturePerks,
    emailCaptureCta, emailCaptureNote,
    featuredAffiliateProducts[]{
      _type == "reference" => @->{
        _id,
        productName,
        emoji,
        description,
        "amazonUrl": coalesce(amazonUrlAE, amazonUrlUS, amazonUrlUK, "#"),
        "priceRange": priceRangeAE,
        image{ asset->{ url } }
      },
      _type != "reference" => {
        emoji,
        label,
        productName,
        description,
        amazonUrl,
        priceRange,
        image{ asset->{ url } }
      }
    },
    heroImage{ asset->{ _id, url } }
  }`;
  const data = await client.fetch(query);

  if (!data?.featuredAffiliateProducts?.length) {
    const standaloneProducts = await client.fetch(`*[_type == "affiliateProduct" && isFeatured == true]{
      _id,
      productName,
      emoji,
      description,
      "amazonUrl": coalesce(amazonUrlAE, amazonUrlUS, amazonUrlUK, "#"),
      "priceRange": priceRangeAE,
      image{ asset->{ url } }
    }`);
    if (data) {
      data.featuredAffiliateProducts = standaloneProducts;
    }
  }

  return data;
}

export async function getLatestBlogPosts(limit = 3) {
  // Posts without publishedAt used to sort to the top; fall back to _createdAt
  const query = `*[_type == "blog" && defined(slug.current)] | order(coalesce(publishedAt, _createdAt) desc)[0...${limit}]{
    _id, title, slug, shortDescription, categories, readTime,
    mainImage{ asset->{ url } }
  }`;
  return await client.fetch(query);
}

export async function getAllBlogPosts() {
  const query = `*[_type == "blog" && defined(slug.current)] | order(coalesce(publishedAt, _createdAt) desc) {
    _id, title, slug { current }, shortDescription,
    mainImage { asset->{ url } }, author,
    "publishedAt": coalesce(publishedAt, _createdAt), _updatedAt,
    categories, isFeatured, metaTitle, metaDescription, canonicalUrl, readTime
  }`;
  return await client.fetch(query);
}

export async function getBlogBySlug(slug: string) {
  const query = `*[_type == "blog" && slug.current == $slug][0]{
    _id, title, slug { current }, shortDescription,
    mainImage{ asset->{ url } }, seoImage{ asset->{ url } },
    author, "publishedAt": coalesce(publishedAt, _createdAt), _updatedAt, categories,
    metaTitle, metaDescription, metaKeywords, canonicalUrl,
    readTime, hasAffiliateLinks,
    affiliateProducts[]{
      _type == "reference" => @->{
        _id,
        productName,
        emoji,
        description,
        "amazonUrl": coalesce(amazonUrlAE, amazonUrlUS, amazonUrlUK, "#"),
        "priceRange": priceRangeAE,
        image{ asset->{ url } }
      },
      _type != "reference" => {
        rank,
        emoji,
        productName,
        verdict,
        description,
        pros,
        amazonUrl,
        priceRange,
        isBestPick,
        image{ asset->{ url } }
      }
    },
    sidebarCtaTitle, sidebarCtaDescription, body,
    relatedDestinations[]->{ _id, name, country, slug, image{ asset->{ url } }, description, intro }
  }`;
  const data = await client.fetch(query, { slug });

  if (data && (!data.affiliateProducts || data.affiliateProducts.length === 0)) {
    const standaloneProducts = await client.fetch(`*[_type == "affiliateProduct" && isFeatured == true]{
      _id,
      productName,
      emoji,
      description,
      "amazonUrl": coalesce(amazonUrlAE, amazonUrlUS, amazonUrlUK, "#"),
      "priceRange": priceRangeAE,
      image{ asset->{ url } }
    }`);
    data.affiliateProducts = standaloneProducts;
  }

  return data;
}

export async function getAllBlogSlugs() {
  const query = `*[_type == "blog" && defined(slug.current)][].slug.current`;
  return await client.fetch<string[]>(query);
}

export async function getAllDestinationSlugs() {
  const query = `*[_type == "destination" && defined(slug.current)][].slug.current`;
  return await client.fetch<string[]>(query);
}

type DestinationLink = NonNullable<import('@/types').Blog['relatedDestinations']>[number];

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Destination guides a blog post should link to: the ones picked in Studio,
 * then any other destination the post names, most-mentioned first. Most posts
 * have no picks, so without this they never linked to the destination pages.
 */
export async function getDestinationsForPost(
  post: { title?: string; body?: unknown; relatedDestinations?: DestinationLink[] },
  limit = 6
): Promise<DestinationLink[]> {
  const picked = (post.relatedDestinations ?? []).filter(Boolean);
  if (picked.length >= limit) return picked.slice(0, limit);

  const blocks = Array.isArray(post.body) ? (post.body as { _type?: string; children?: { text?: string }[] }[]) : [];
  const text = [
    post.title ?? '',
    ...blocks.filter((b) => b._type === 'block').map((b) => (b.children ?? []).map((c) => c.text ?? '').join('')),
  ].join('\n');

  const all: DestinationLink[] = await client.fetch(
    `*[_type == "destination" && defined(slug.current) && !(_id in path("drafts.**"))]{ _id, name, country, slug, image{ asset->{ url } }, description, intro }`
  );
  const pickedIds = new Set(picked.map((d) => d._id));
  const mentioned = all
    .filter((d) => d.name && !pickedIds.has(d._id))
    .map((d) => ({ d, count: (text.match(new RegExp(`\\b${escapeRegExp(d.name)}\\b`, 'g')) ?? []).length }))
    .filter((m) => m.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((m) => m.d);
  return [...picked, ...mentioned].slice(0, limit);
}
