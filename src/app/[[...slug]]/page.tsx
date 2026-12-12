import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageView } from '@/components/PageView';
import { allSlugs, getPage } from '@/lib/content';

export const dynamicParams = false;

export function generateStaticParams() {
  return allSlugs().map((s) => ({ slug: s ? s.split('/') : [] }));
}

type Props = { params: Promise<{ slug?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getPage((slug ?? []).join('/'));
  if (!page) return {};
  const path = `/${(slug ?? []).join('/')}`;
  return {
    title: page.slug === '' ? { absolute: page.meta.title } : page.meta.title,
    description: page.meta.description,
    alternates: { canonical: path },
    openGraph: { title: page.meta.title, description: page.meta.description, url: path },
  };
}

export default async function ContentPage({ params }: Props) {
  const { slug } = await params;
  const page = getPage((slug ?? []).join('/'));
  if (!page) notFound();
  return <PageView page={page} />;
}
