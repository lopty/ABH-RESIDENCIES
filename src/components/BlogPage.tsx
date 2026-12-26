import React, { useState, useEffect } from "react";
import { ArrowLeft, Clock, Calendar, User, Search, ChevronRight, ExternalLink, MessageCircle } from "lucide-react";
import { blogPosts as staticPosts } from "../blogData";
import { renderInlineLinks } from "./renderInlineLinks";

interface BlogPageProps {
  onShowConsultation: () => void;
  onNavigate: (path: string) => void;
  initialSlug?: string;
}

interface UnifiedPost {
  slug: string;
  title: string;
  category: string;
  date: string;
  readTime: string;
  image: string;
  summary: string;
  content: string;
  isFromDB: boolean;
  videoUrl?: string;
  sourceUrl?: string;
  sourceName?: string;
  author?: string;
  aiGenerated?: boolean;
  relatedLinks?: { label: string; href: string }[];
  metaTitle?: string;
  metaDescription?: string;
  updated?: string;
  tags?: string[];
  faq?: { question: string; answer: string }[];
  table?: { headers: string[]; rows: { cells: string[] }[] };
}

const WHATSAPP = "971554226593";

function embedVideo(url: string) {
  if (!url) return null;
  let src = "";
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (yt) src = `https://www.youtube.com/embed/${yt[1]}`;
  else if (vm) src = `https://player.vimeo.com/video/${vm[1]}`;
  if (!src) return null;
  return (
    <div className="aspect-video w-full mb-8">
      <iframe src={src} className="w-full h-full" allowFullScreen title="Video" />
    </div>
  );
}

function renderContent(content: string) {
  if (!content) return null;
  if (content.trimStart().startsWith("<")) {
    return (
      <div
        className="prose prose-lg max-w-none text-gray-700 leading-relaxed
          prose-headings:font-serif prose-headings:text-[#1C2B4A] prose-headings:font-light
          prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4
          prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3
          prose-p:mb-5 prose-p:text-[15px]
          prose-a:text-[#C9A96E] prose-a:no-underline hover:prose-a:underline
          prose-strong:text-[#1C2B4A] prose-strong:font-semibold
          prose-ul:my-4 prose-li:mb-2"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }
  // Plain-text posts support heading/list markers: "## ", "### ", "- ".
  const paras = content.split("\n\n").filter(Boolean);
  const blocks: React.ReactNode[] = [];
  let standfirstDone = false;
  for (let i = 0; i < paras.length; i++) {
    const p = paras[i];
    if (p.startsWith("## ")) {
      blocks.push(
        <h2 key={i} className="font-serif text-xl sm:text-2xl font-semibold text-[#1C2B4A] mt-10 mb-4">
          {renderInlineLinks(p.slice(3))}
        </h2>
      );
    } else if (p.startsWith("### ")) {
      blocks.push(
        <h3 key={i} className="font-serif text-lg sm:text-xl font-semibold text-[#1C2B4A] mt-8 mb-3">
          {renderInlineLinks(p.slice(4))}
        </h3>
      );
    } else if (p.startsWith("- ")) {
      const items: string[] = [];
      while (i < paras.length && paras[i].startsWith("- ")) { items.push(paras[i].slice(2)); i++; }
      i--;
      blocks.push(
        <ul key={i} className="list-disc pl-6 space-y-2 text-[15px] text-gray-700 leading-relaxed">
          {items.map((item, j) => <li key={j}>{renderInlineLinks(item)}</li>)}
        </ul>
      );
    } else if (!standfirstDone) {
      standfirstDone = true;
      blocks.push(
        <p key={i} className="font-medium text-[#1A1A1A] text-base sm:text-lg border-l-4 border-[#C9A96E] pl-6 py-1 bg-[#F8F6F2]/40">
          {renderInlineLinks(p)}
        </p>
      );
    } else {
      blocks.push(
        <p key={i} className="text-[15px] text-gray-700 leading-relaxed">{renderInlineLinks(p)}</p>
      );
    }
  }
  return <div className="space-y-5">{blocks}</div>;
}

function isoDate(display: string, fallback?: string): string {
  if (fallback && /^\d{4}-\d{2}-\d{2}$/.test(fallback)) return fallback;
  const months: Record<string, string> = { January: "01", February: "02", March: "03", April: "04", May: "05", June: "06", July: "07", August: "08", September: "09", October: "10", November: "11", December: "12" };
  const m = display.match(/^([A-Za-z]+) (\d{1,2}), (\d{4})$/);
  if (m && months[m[1]]) return `${m[3]}-${months[m[1]]}-${m[2].padStart(2, "0")}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(display)) return display.slice(0, 10);
  return display;
}

export default function BlogPage({ onShowConsultation, onNavigate, initialSlug }: BlogPageProps) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activePost, setActivePost] = useState<UnifiedPost | null>(null);
  const [allPosts, setAllPosts] = useState<UnifiedPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true);
      let dbPosts: UnifiedPost[] = [];
      try {
        const r = await fetch("/api/blog");
        if (r.ok) {
          const data = await r.json();
          dbPosts = data.map((p: any) => ({
            slug: p.slug,
            title: p.title,
            category: p.category,
            date: p.published_date || "",
            readTime: p.read_time || "5 min read",
            image: p.image_url || "",
            summary: p.summary || "",
            content: p.content || "",
            isFromDB: true,
            videoUrl: p.video_url || "",
            sourceUrl: p.source_url || "",
            sourceName: p.source_name || "",
            author: p.author || "AD Residences Editorial",
            aiGenerated: p.ai_generated || false,
          }));
        }
      } catch (_) {}

      const dbSlugs = new Set(dbPosts.map((p) => p.slug));
      const staticNorm: UnifiedPost[] = staticPosts
        .filter((p) => !dbSlugs.has(p.slug))
        .map((p) => ({
          slug: p.slug,
          title: p.title,
          category: p.category,
          date: p.date,
          readTime: p.readTime,
          image: p.image,
          summary: p.summary,
          content: p.content.join("\n\n"),
          isFromDB: false,
          author: p.author || "Pranav Chaudhary",
          relatedLinks: p.relatedLinks || [],
          metaTitle: p.metaTitle,
          metaDescription: p.metaDescription,
          updated: p.updated,
          tags: p.tags,
          faq: p.faq,
          table: p.table,
        }));

      const merged = [...dbPosts, ...staticNorm];
      setAllPosts(merged);

      if (initialSlug) {
        const match = merged.find((p) => p.slug === initialSlug);
        if (match) { setActivePost(match); window.scrollTo({ top: 0, behavior: "instant" }); }
      }
      setLoading(false);
    };
    fetchPosts();
  }, []);

  useEffect(() => {
    if (!allPosts.length) return;
    if (initialSlug) {
      const match = allPosts.find((p) => p.slug === initialSlug);
      if (match) { setActivePost(match); window.scrollTo({ top: 0, behavior: "instant" }); return; }
    }
    setActivePost(null);
  }, [initialSlug, allPosts.length]);

  // Per-post title/description/Article schema — runs regardless of how activePost
  // was set (direct URL load or in-app click), since only handleSelectPost used to
  // set document.title, leaving direct-loaded post URLs stuck on the generic
  // /blog title and with no Article schema at all.
  useEffect(() => {
    const SITE = "https://residenceabudhabi.com";
    const schemaId = "blog-post-schema";
    if (!activePost) {
      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (canonical) canonical.href = SITE + "/blog";
      document.getElementById(schemaId)?.remove();
      return;
    }
    const pageTitle = `${activePost.metaTitle || activePost.title} | AD Residences`;
    const pageDescription = activePost.metaDescription || activePost.summary;
    const publishedIso = isoDate(activePost.date);
    const modifiedIso = isoDate(activePost.date, activePost.updated);
    document.title = pageTitle;
    const articleCanonical = SITE + '/blog/' + activePost.slug;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = articleCanonical;
    const setMeta = (attr: string, key: string, content: string) => {
      if (!content) return;
      let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!tag) { tag = document.createElement('meta'); tag.setAttribute(attr, key); document.head.appendChild(tag); }
      tag.content = content;
    };
    setMeta('property', 'og:url', articleCanonical);
    setMeta('property', 'og:title', pageTitle);
    setMeta('property', 'og:description', pageDescription);
    setMeta('property', 'og:type', 'article');
    setMeta('property', 'og:image', activePost.image);
    setMeta('property', 'article:published_time', publishedIso);
    setMeta('property', 'article:modified_time', modifiedIso);
    setMeta('property', 'article:section', activePost.category);
    setMeta('name', 'description', pageDescription);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', pageTitle);
    setMeta('name', 'twitter:description', pageDescription);
    setMeta('name', 'twitter:image', activePost.image);
    if (activePost.tags?.length) setMeta('name', 'keywords', activePost.tags.join(', '));

    let el = document.getElementById(schemaId);
    if (!el) {
      el = document.createElement("script");
      el.id = schemaId;
      el.setAttribute("type", "application/ld+json");
      document.head.appendChild(el);
    }
    const isEditorial = !activePost.author || activePost.author.trim().toLowerCase() === "ad residences editorial";
    const author = isEditorial
      ? { "@type": "Organization", "@id": `${SITE}/#organization`, name: "AD Residences" }
      : {
          "@type": "Person",
          name: activePost.author,
          url: `${SITE}/about`,
          worksFor: { "@id": `${SITE}/#organization` },
        };
    el.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          "@id": `${articleCanonical}#article`,
          headline: activePost.title,
          description: pageDescription,
          image: activePost.image,
          author,
          publisher: {
            "@type": "Organization",
            "@id": `${SITE}/#organization`,
            name: "AD Residences",
            logo: { "@type": "ImageObject", url: `${SITE}/favicon.svg` },
          },
          datePublished: publishedIso,
          dateModified: modifiedIso,
          inLanguage: "en-AE",
          articleSection: activePost.category,
          keywords: activePost.tags?.join(", "),
          url: articleCanonical,
          mainEntityOfPage: { "@type": "WebPage", "@id": articleCanonical },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE },
            { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
            { "@type": "ListItem", position: 3, name: activePost.title, item: articleCanonical },
          ],
        },
      ],
    });
    return () => { document.getElementById(schemaId)?.remove(); };
  }, [activePost]);

  const handleSelectPost = (post: UnifiedPost) => {
    setActivePost(post);
    window.history.pushState({}, "", `/blog/${post.slug}`);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleBack = () => {
    setActivePost(null);
    window.history.pushState({}, "", "/blog");
    window.scrollTo({ top: 0, behavior: "instant" });
    document.title = "Abu Dhabi Real Estate Blog | AD Residences";
  };

  const categories = ["All", "Market News", "Investment Guides", "Area Profiles", "Off Plan", "Buyer Guides"];
  const filteredPosts = allPosts.filter((p) => {
    const catOk = activeCategory === "All" || p.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const searchOk = !q || p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q);
    return catOk && searchOk;
  });

  if (activePost) {
    return (
      <div className="min-h-screen pt-24 pb-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <a href="/blog" onClick={(e) => { e.preventDefault(); handleBack(); }}
            className="group flex items-center space-x-2 text-xs uppercase tracking-widest font-bold text-gray-500 hover:text-[#C9A96E] transition-colors mb-10 focus:outline-none cursor-pointer">
            <ArrowLeft size={14} className="transform group-hover:-translate-x-1 transition-transform" />
            <span>Back to Blog</span>
          </a>

          <div className="mb-4 flex items-center gap-2 flex-wrap">
            <span className="bg-[#C9A96E] text-white text-[9px] font-bold uppercase tracking-widest py-1 px-2.5">{activePost.category}</span>
            {activePost.aiGenerated && <span className="bg-purple-600 text-white text-[9px] font-bold uppercase tracking-widest py-1 px-2.5">AI Editorial</span>}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-light text-[#1A1A1A] leading-tight tracking-tight mb-4">
            {activePost.title}
          </h1>

          <p className="text-base text-gray-600 mb-6 leading-relaxed border-l-2 border-[#C9A96E] pl-4">
            {activePost.summary}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-[10px] font-bold uppercase tracking-wider text-gray-400 font-mono mb-8">
            <span className="flex items-center space-x-1"><Calendar size={12} className="text-[#C9A96E]" /><span>{activePost.date}</span></span>
            <span>•</span>
            <span className="flex items-center space-x-1"><Clock size={12} className="text-[#C9A96E]" /><span>{activePost.readTime}</span></span>
            <span>•</span>
            <span className="flex items-center space-x-1"><User size={12} className="text-[#C9A96E]" /><span>{activePost.author || "AD Residences Editorial"}</span></span>
            {activePost.updated && (<><span>•</span><span>Updated {activePost.updated}</span></>)}
          </div>

          {activePost.image && (
            <div className="aspect-[16/9] bg-gray-100 overflow-hidden mb-8">
              <img src={activePost.image} alt={activePost.title} className="w-full h-full object-cover" />
              {activePost.sourceName && activePost.sourceUrl && (
                <p className="text-[10px] text-gray-400 mt-1">
                  Image: <a href={activePost.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#C9A96E]">{activePost.sourceName}</a>
                </p>
              )}
            </div>
          )}

          {activePost.videoUrl && embedVideo(activePost.videoUrl)}

          <article className="mb-10 border-b border-[#EAE6DF] pb-10">
            {renderContent(activePost.content)}
          </article>

          {activePost.table && (
            <section className="mb-10">
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1C2B4A] mb-4">Attributes to compare and verify</h2>
              <div className="overflow-x-auto border border-[#EAE6DF]">
                <table className="w-full text-left text-[15px] text-gray-700">
                  <thead>
                    <tr className="bg-[#F8F6F2]">
                      {activePost.table.headers.map((h) => (
                        <th key={h} className="px-4 py-3 font-semibold text-[#1C2B4A] border-b border-[#EAE6DF]">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activePost.table.rows.map((row, i) => (
                      <tr key={i} className="border-b border-[#EAE6DF] last:border-b-0">
                        {(row.cells ?? (row as unknown as string[])).map((cell, j) => (
                          <td key={j} className="px-4 py-3 align-top leading-relaxed">{renderInlineLinks(cell)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activePost.faq && activePost.faq.length > 0 && (
            <section className="mb-10">
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1C2B4A] mb-4">Frequently asked questions</h2>
              <div className="space-y-6">
                {activePost.faq.map((item) => (
                  <div key={item.question}>
                    <h3 className="font-serif text-lg font-semibold text-[#1C2B4A] mb-2">{item.question}</h3>
                    <p className="text-[15px] text-gray-700 leading-relaxed">{renderInlineLinks(item.answer)}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activePost.sourceUrl && (
            <div className="border border-[#EAE6DF] p-4 mb-8 flex items-start space-x-3">
              <ExternalLink size={14} className="text-[#C9A96E] mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] text-gray-400 uppercase tracking-widest font-bold mb-1">Source</p>
                <a href={activePost.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-[#C9A96E] hover:underline">
                  {activePost.sourceName || activePost.sourceUrl}
                </a>
              </div>
            </div>
          )}

          <div className="bg-[#F8F6F2] p-8 border border-[#EAE6DF] text-center space-y-5 mb-10">
            <div className="w-10 h-0.5 bg-[#C9A96E] mx-auto" />
            <h3 className="font-serif text-2xl font-normal text-slate-900 leading-tight">
              Interested in Abu Dhabi Property?
            </h3>
            <p className="text-xs text-gray-500 font-light max-w-lg mx-auto leading-relaxed">
              Our advisors coordinate off-plan allocations, pricing structures, and golden visa portfolios for serious investors.
            </p>
            <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
              <button onClick={onShowConsultation}
                className="bg-[#1C2B4A] hover:bg-[#131E33] text-white text-[10px] font-bold tracking-widest uppercase px-6 py-3.5 rounded-none w-full sm:w-auto transition-all cursor-pointer">
                Book a Consultation
              </button>
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center space-x-2 border border-[#1C2B4A] text-[#1C2B4A] hover:bg-[#1C2B4A] hover:text-white text-[10px] font-bold tracking-widest uppercase px-6 py-3.5 w-full sm:w-auto transition-all">
                <MessageCircle size={13} /><span>WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-serif text-xl font-normal text-gray-950 border-b border-gray-100 pb-3">Further Reading</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activePost.relatedLinks && activePost.relatedLinks.length > 0
                ? activePost.relatedLinks.filter((link) => typeof link === 'object' && !!link.href).map((link) => (
                    <a key={link.href} href={link.href} onClick={(e) => { e.preventDefault(); onNavigate(link.href); }}
                      className="p-5 border border-[#EAE6DF] hover:border-[#C9A96E] bg-white text-left transition-all cursor-pointer space-y-2 block">
                      <h5 className="font-serif text-base font-normal text-gray-900 line-clamp-2 leading-snug">{link.label}</h5>
                      <span className="text-[10px] font-bold text-[#1C2B4A] uppercase tracking-widest block pt-1">READ MORE →</span>
                    </a>
                  ))
                : allPosts.filter((p) => p.slug !== activePost.slug).slice(0, 2).map((post) => (
                    <a key={post.slug} href={`/blog/${post.slug}`} onClick={(e) => { e.preventDefault(); handleSelectPost(post); }}
                      className="p-5 border border-[#EAE6DF] hover:border-[#C9A96E] bg-white text-left transition-all cursor-pointer space-y-2 block">
                      <span className="text-[9px] font-bold uppercase tracking-widest text-[#C9A96E]">{post.category}</span>
                      <h5 className="font-serif text-base font-normal text-gray-900 line-clamp-2 leading-snug">{post.title}</h5>
                      <span className="text-[10px] font-bold text-[#1C2B4A] uppercase tracking-widest block pt-1">READ ARTICLE →</span>
                    </a>
                  ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-28 pb-20 bg-[#F8F6F2]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 space-y-4">
          <span className="text-xs font-semibold tracking-[0.4em] uppercase text-[#C9A96E] block">Market Briefings & Editorials</span>
          <h1 className="font-serif text-3xl sm:text-5xl font-light text-[#1A1A1A] tracking-tight">Abu Dhabi Real Estate Blog</h1>
          <p className="text-xs sm:text-sm text-gray-500 font-light max-w-xl mx-auto leading-relaxed">
            Market analysis, investment guides, project spotlights, and economy insights compiled by our advisory team — updated daily.
          </p>
        </div>

        <div className="bg-white p-5 border border-[#EAE6DF] mb-12 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            {categories.map((cat) => (
              <button key={cat} onClick={() => setActiveCategory(cat)}
                className={`text-[9px] font-bold tracking-widest uppercase py-2 px-3 transition-colors cursor-pointer ${activeCategory === cat ? "bg-[#1C2B4A] text-white" : "bg-[#F8F6F2] text-gray-600 hover:bg-[#EAE6DF]"}`}>
                {cat}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-72">
            <input type="text" placeholder="Search articles..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-[#F8F6F2] py-2 px-3 pl-9 border border-[#EAE6DF] focus:border-[#C9A96E] focus:outline-none rounded-none" />
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-16 text-gray-400 text-sm">Loading articles...</div>
        ) : filteredPosts.length === 0 ? (
          <div className="bg-white border border-[#EAE6DF] p-10 text-center max-w-md mx-auto space-y-4">
            <Search size={32} className="mx-auto text-gray-300" />
            <h4 className="font-serif text-xl font-light text-gray-800">No articles found</h4>
            <button onClick={() => { setActiveCategory("All"); setSearchQuery(""); }}
              className="bg-[#1C2B4A] text-white text-[9px] font-bold tracking-widest uppercase px-5 py-2.5 cursor-pointer">
              RESET FILTER
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPosts.map((post) => (
              <a key={post.slug} href={`/blog/${post.slug}`} onClick={(e) => { e.preventDefault(); handleSelectPost(post); }}
                className="group bg-white border border-[#EAE6DF] overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col">
                <div className="relative overflow-hidden aspect-[16/10] bg-gray-50">
                  {post.image ? (
                    <img src={post.image} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                  ) : (
                    <div className="w-full h-full bg-[#1C2B4A] flex items-center justify-center">
                      <span className="text-[#C9A96E] font-serif text-lg opacity-50">AD Residences</span>
                    </div>
                  )}
                  <div className="absolute top-4 left-4 flex items-center gap-1.5">
                    <span className="bg-[#C9A96E] text-white text-[9px] font-bold uppercase tracking-widest py-1 px-2 shadow-sm">{post.category}</span>
                    {post.aiGenerated && <span className="bg-purple-600 text-white text-[9px] font-bold uppercase tracking-widest py-1 px-2">AI</span>}
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-[9px] font-bold tracking-wider text-gray-400 font-mono">
                      <span>{post.date}</span><span>•</span><span>{post.readTime}</span>
                    </div>
                    <h4 className="font-serif text-lg sm:text-xl font-normal text-gray-900 group-hover:text-[#C9A96E] transition-colors leading-snug line-clamp-2">{post.title}</h4>
                    <p className="text-xs text-gray-500 font-light line-clamp-3 leading-relaxed">{post.summary}</p>
                  </div>
                  <div className="pt-2 border-t border-[#F8F6F2] flex justify-between items-center">
                    <span className="text-[10px] font-bold tracking-widest uppercase text-[#1C2B4A] group-hover:text-[#C9A96E] transition-colors">READ ARTICLE →</span>
                    <ChevronRight size={14} className="text-[#1C2B4A] group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
