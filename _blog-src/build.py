import re, json, glob, html, datetime, os, sys
import markdown
SITE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=open(f"{SITE}/privacy.html").read()
lines=src.split("\n")
head_end=src.index("</head>")
header_block=src[src.index("<body>"):src.index("</header>")+len("</header>")].replace('<a class="navlink" href="/#faq"','<a class="navlink" href="/blog/" style="color: #3F4651; text-decoration: none">Blog</a>\n<a class="navlink" href="/#faq"',1)
import re as _re
header_block=_re.sub(r'<a class="btn" href="/#book"([^>]*)>Book a call</a>', r'<a class="btn" href="/demo?src=blog-nav"\1>Free custom demo</a>', header_block)
header_block=_re.sub(r'href="/demo\?src=[a-z-]+"', 'href="/demo?src=blog-nav"', header_block)
QUOTE_SLUGS={"how-to-follow-up-on-a-contractor-quote","what-to-do-when-a-quote-goes-quiet","roof-replacement-estimate-follow-up","follow-up-on-water-heater-quote"}
footer_block=src[src.index("<footer"):]
style_block=src[src.index("<style>"):src.index("</style>")+8] if "<style>" in src else ""
fonts='<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">'
extra_css="""<style>
.post h1{font-family:Fraunces,Georgia,serif;font-weight:400;font-size:clamp(32px,4.4vw,46px);line-height:1.12;color:#0B1220;margin:12px 0 18px;letter-spacing:-.01em}
.post h2{font-family:Fraunces,Georgia,serif;font-weight:400;font-size:28px;line-height:1.2;color:#0B1220;margin:44px 0 12px}
.post p,.post li{color:#3F4651}.post strong{color:#0B1220}
.post ul,.post ol{padding-left:22px}.post li{margin:6px 0}
.meta{font-size:14px;color:#6B7585}
.cta{margin-top:48px;background:#0B1220;color:#C5CEDB;border-radius:16px;padding:28px 30px}
.cta h2{color:#fff;margin-top:0}.cta a{color:#7FB2F0}
.card a{text-decoration:none}.card h3{font-family:Fraunces,Georgia,serif;font-weight:400;font-size:24px;line-height:1.2;color:#0B1220;margin:8px 0 10px}
</style>"""
def page(title, desc, canon, body, ld, ogtype="article"):
    return f"""<!doctype html>
<html lang="en">
<head>
<!-- Google tag (gtag.js) -->
<script src="/ga-gate.js"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', 'G-PPDL42P7N1');
</script>
<script src="/src-track.js"></script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{canon}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#0B1220">
<meta property="og:type" content="{ogtype}">
<meta property="og:url" content="{canon}">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:image" content="https://buckheadai.co/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">
{json.dumps(ld)}
</script>
{fonts}
{style_block}
{extra_css}
</head>
{header_block}
{body}
{footer_block}"""
posts=[]
for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),"*.md")):
    t=open(f).read()
    fm,md=t.split("---",2)[1:]
    meta=dict(l.split(": ",1) for l in fm.strip().split("\n"))
    meta["md"]=md.strip(); posts.append(meta)
posts.sort(key=lambda p:p["date"])
publish_through = sys.argv[1] if len(sys.argv)>1 else "9999-12-31"
live=[p for p in posts if p["date"]<=publish_through]
UNLISTED={"med-spa-missed-calls","real-estate-speed-to-lead"}  # stay live, but not listed or linked
listed=[p for p in live if p["slug"] not in UNLISTED]
os.makedirs(f"{SITE}/blog",exist_ok=True)
def nice(d): return datetime.date.fromisoformat(d).strftime("%B %-d, %Y")
for f_ in glob.glob(f"{SITE}/blog/*.html"):
    os.remove(f_)
for p in live:
    canon=f"https://buckheadai.co/blog/{p['slug']}"
    htmlbody=markdown.markdown(p["md"])
    # FAQ schema
    faqs=re.findall(r"\*\*(.+?\?)\*\*\n(.+?)(?:\n\n|$)", p["md"].split("## Frequently asked questions")[-1], re.S) if "## Frequently asked questions" in p["md"] else []
    ld=[{"@context":"https://schema.org","@type":"BlogPosting","headline":p["title"],"description":p["description"],"datePublished":p["date"],"author":{"@type":"Person","name":"Cyril Abraham","jobTitle":"Founder","worksFor":{"@type":"Organization","name":"Buckhead AI","url":"https://buckheadai.co"},"sameAs":["https://www.linkedin.com/company/buckheadai/"]},"publisher":{"@type":"Organization","name":"Buckhead AI","logo":{"@type":"ImageObject","url":"https://buckheadai.co/logo.png"}},"mainEntityOfPage":canon,"image":"https://buckheadai.co/og-image.png"}]
    if faqs: ld.append({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q.strip(),"acceptedAnswer":{"@type":"Answer","text":re.sub(r"\[(.+?)\]\(.+?\)",r"\1",a.strip())}} for q,a in faqs]})
    body=f"""<main class="wrap post" style="max-width: 760px; padding-top: 64px; padding-bottom: 96px; line-height: 1.7; font-size: 17px; color: #3F4651">
<p class="eyebrow" style="color:#1F5FBF;margin:0"><a href="/blog/" style="text-decoration:none">Blog</a> · {html.escape(p['niche'])}</p>
<h1>{html.escape(p['title'])}</h1>
<p class="meta">By Cyril Abraham, Founder of Buckhead AI · {nice(p['date'])}</p>
{htmlbody}
<p class="meta" style="margin-top:40px;border-top:1px solid #DCE3EE;padding-top:20px"><strong>About the author:</strong> Cyril Abraham is the founder of Buckhead AI in Atlanta. He has built software for small businesses since founding Buckhead Apps in 2016, and now sets up AI that answers leads and follows up on quotes.</p>
<div class="cta" style="background:#F4F7FB;color:#3F4651"><h2 style="color:#0B1220;margin-top:0">Related reading</h2><ul>{"".join(f'<li><a href="/blog/{q["slug"]}" style="color:#1F5FBF">{html.escape(q["title"])}</a></li>' for q in [x for x in reversed(listed) if x["slug"]!=p["slug"]][:2])}<li><a href="/" style="color:#1F5FBF">How Buckhead AI helps home-service businesses answer every lead</a></li><li><a href="/demo?src=blog-related" style="color:#1F5FBF">Get a free custom demo built on your business</a></li></ul></div>
</main>"""
    out=page(f"{p['title']} | Buckhead AI", p["description"], canon, body, ld)
    if p["slug"] in QUOTE_SLUGS:
        out=out.replace('href="/demo?src=blog-nav"','href="/quote-follow-up/demo?src=blog-nav"').replace('href="/demo?src=blog-related"','href="/quote-follow-up/demo?src=blog-related"')
    open(f"{SITE}/blog/{p['slug']}.html","w").write(out)
cards="".join(f"""<article class="card"><a href="/blog/{p['slug']}.html"><p class="eyebrow" style="color:#1F5FBF;margin:0">{html.escape(p['niche'])}</p><h3>{html.escape(p['title'])}</h3><p style="color:#3F4651;margin:0">{html.escape(p['description'])}</p><p class="meta" style="margin-bottom:0">{nice(p['date'])}</p></a></article>""" for p in reversed(listed))
idx=f"""<main class="wrap" style="padding-top: 64px; padding-bottom: 96px">
<p class="eyebrow" style="color:#1F5FBF;margin:0">Blog</p>
<h1 class="h2" style="margin:10px 0 14px">Practical AI for small businesses</h1>
<p style="color:#3F4651;font-size:18px;max-width:640px;margin:0 0 36px">Straight answers on putting AI to work for plumbing, roofing and other home-service businesses: calls, leads, follow-up, reviews and the busywork in between.</p>
<div class="grid">{cards}</div>
</main>"""
open(f"{SITE}/blog/index.html","w").write(page("Blog | Buckhead AI","Practical guides on putting AI to work in small businesses: missed calls, lead follow-up, reviews and the busywork in between.","https://buckheadai.co/blog",idx,{"@context":"https://schema.org","@type":"Blog","name":"Buckhead AI Blog","url":"https://buckheadai.co/blog"},"website"))
print("built", [p["slug"] for p in posts], "listed:", [p["slug"] for p in live])
