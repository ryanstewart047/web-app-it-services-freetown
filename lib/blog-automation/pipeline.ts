import { prisma } from '@/lib/prisma';
import { getUnprocessedFeedItems } from './rssParser';
import { scrapeArticleContent } from './scraper';
import { generateBlogDraft } from './llmWriter';
import { PipelineResult } from './types';

function createSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  const shortId = Math.random().toString(36).substring(2, 7);
  return `${base.slice(0, 50)}-${shortId}`;
}

/**
 * Runs the end-to-end automated news pipeline:
 * 1. RSS check & deduplication
 * 2. Web scraping & HTML sanitization
 * 3. LLM generation with strict anti-AI rules
 * 4. DB insertion with status = 'draft' (NEVER auto-published)
 */
export async function runBlogAutomationPipeline(options: {
  maxArticles?: number;
  timeBudgetMs?: number;
} = {}): Promise<PipelineResult> {
  const startedAt = Date.now();
  const maxArticles = Math.max(1, Math.min(3, options.maxArticles ?? 2));
  const timeBudgetMs = Math.max(10000, Math.min(50000, options.timeBudgetMs ?? 38000));
  const errors: string[] = [];
  const createdDrafts: Array<{
    id: string;
    title: string;
    slug: string;
    sourceUrl: string;
  }> = [];

  console.log('[Blog Pipeline] Starting automated tech news scan...');

  // Step 1: Discover new unprocessed items
  let feedItems = [] as Awaited<ReturnType<typeof getUnprocessedFeedItems>>;
  try {
    feedItems = await getUnprocessedFeedItems(4);
  } catch (err: any) {
    console.error('[Blog Pipeline] Feed/DB discovery failed:', err?.message || err);
    return {
      success: false,
      feedItemsFound: 0,
      newArticlesScraped: 0,
      draftsCreated: 0,
      drafts: [],
      skipped: 0,
      error: `Feed scan failed: ${err?.message || 'Database or RSS error'}`,
      errors: [err?.message || 'Feed scan failed'],
    };
  }
  console.log(`[Blog Pipeline] Found ${feedItems.length} unprocessed RSS items.`);

  if (feedItems.length === 0) {
    return {
      success: true,
      feedItemsFound: 0,
      newArticlesScraped: 0,
      draftsCreated: 0,
      drafts: [],
      skipped: 0,
      errors: [],
    };
  }

  let scrapedCount = 0;
  let skippedCount = 0;

  for (const item of feedItems) {
    if (createdDrafts.length >= maxArticles) {
      console.log(`[Blog Pipeline] Reached target limit of ${maxArticles} drafts.`);
      break;
    }

    const elapsedMs = Date.now() - startedAt;
    if (elapsedMs > timeBudgetMs) {
      console.log(`[Blog Pipeline] Stopping loop cleanly at ${elapsedMs}ms to stay inside serverless budget.`);
      break;
    }

    try {
      console.log(`[Blog Pipeline] Scraping: "${item.title}" (${item.link})`);
      const article = await scrapeArticleContent(
        item.link,
        item.source,
        item.title,
        item.fullFeedContent
      );

      if (!article || article.wordCount < 80) {
        console.warn(`[Blog Pipeline] Content insufficient for ${item.link}, skipping.`);
        skippedCount++;
        continue;
      }

      scrapedCount++;
      console.log(
        `[Blog Pipeline] Scraped ${article.wordCount} words. Generating article with LLM...`
      );

      const draftContent = await generateBlogDraft(article);
      const slug = createSlug(draftContent.h1Title).slice(0, 240);

      // Step 4: Transactional DB Injection with status = 'draft' and isPublished = false
      const savedDraft = await prisma.$transaction(async (tx) => {
        // Record feed as processed
        await tx.processedFeed.upsert({
          where: { guidHash: item.guidHash },
          update: {},
          create: {
            guidHash: item.guidHash,
            feedSource: item.source.slice(0, 100),
            sourceUrl: item.link,
            title: item.title.slice(0, 250),
          },
        });

        // Save draft with explicit draft safety locks
        return tx.automatedBlogDraft.create({
          data: {
            title: draftContent.metaTitle.slice(0, 240),
            h1Title: draftContent.h1Title.slice(0, 240),
            slug,
            metaTitle: draftContent.metaTitle.slice(0, 110),
            metaDescription: draftContent.metaDescription.slice(0, 240),
            tldr: draftContent.tldr,
            content: draftContent.combinedContent,
            editorNotes: draftContent.editorNotes,
            sourceUrl: item.link,
            sourceFeed: item.source.slice(0, 100),
            status: 'draft', // Critical safety flag
            isPublished: false, // Critical safety flag
          },
        });
      });

      console.log(
        `[Blog Pipeline] Successfully created draft: "${savedDraft.title}" (ID: ${savedDraft.id})`
      );

      createdDrafts.push({
        id: savedDraft.id,
        title: savedDraft.title,
        slug: savedDraft.slug,
        sourceUrl: savedDraft.sourceUrl || item.link,
      });
    } catch (err: any) {
      console.error(`[Blog Pipeline] Error processing item ${item.link}:`, err.message);
      errors.push(`Failed ${item.link}: ${err.message}`);
    }
  }

  const success = createdDrafts.length > 0;
  const primaryError =
    errors.length > 0
      ? errors[0]
      : feedItems.length === 0
      ? 'All feeds are currently up-to-date (no new stories since last scan).'
      : 'Could not extract usable text from discovered stories.';

  return {
    success,
    feedItemsFound: feedItems.length,
    newArticlesScraped: scrapedCount,
    draftsCreated: createdDrafts.length,
    drafts: createdDrafts,
    skipped: skippedCount,
    error: success ? undefined : primaryError,
    errors,
  };
}
