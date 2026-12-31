import json,html,pathlib,shutil
from premium import render as render_premium
from urllib.parse import quote
root=pathlib.Path(__file__).resolve().parent
dist=root.parent.parent/'public'/'prospectos'; dist.mkdir(parents=True,exist_ok=True)
assets=dist/'assets';assets.mkdir(exist_ok=True)
shutil.copytree(root/'assets',assets,dirs_exist_ok=True)
shutil.copy(root/'styles.css',dist/'styles.css')
shutil.copy(root/'premium.css',dist/'premium.css')
shutil.copy(root/'premium.js',dist/'premium.js')
(dist/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
(dist/'index.html').write_text('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex,nofollow"><title>Apresentações comerciais | Alexandre Feio</title><body style="font-family:Arial;max-width:640px;margin:15vh auto;padding:24px"><h1>Apresentações comerciais</h1><p>Utilize o link fornecido por Alexandre Feio para conhecer a proposta da sua empresa.</p><a href="https://alexandrefeio.com.br">Conhecer Alexandre Feio</a></body></html>')
wa_icon='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 11.5a8.5 8.5 0 0 1-12.6 7.45L3 20l1.03-4.32A8.5 8.5 0 1 1 20 11.5Z" stroke="currentColor" stroke-width="2"/><path d="M8.2 7.7c.4 4 2.1 5.9 6 7.1l1.5-1.7-2.5-1.2-.9 1a6 6 0 0 1-2.6-2.6l.9-.9-1.2-2.6-1.2.9Z" fill="currentColor"/></svg>'
icons=['<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 28S4 20 4 11a6 6 0 0 1 12-1 6 6 0 0 1 12 1c0 9-12 17-12 17Z" stroke-width="2.3"/></svg>','<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="12" stroke-width="2.3"/><path d="M16 8v8l5 3" stroke-width="2.3" stroke-linecap="round"/></svg>','<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 3l4 8 9 1-6 7 1 10-8-5-8 5 1-10-6-7 9-1z" stroke-width="2.3" stroke-linejoin="round"/></svg>']
e=lambda x:html.escape(x,quote=True)
for d in json.loads((root/'prospects.json').read_text()):
 wa='https://wa.me/'+d['whatsapp']; a=lambda message:wa+'?text='+quote(message)
 area=e(d['area']); name=e(d['name']); cta=e(d['cta']); asset=lambda f:'/prospectos/assets/'+f
 tone=d.get('tone', 'pet' if d['slug']=='egua-do-pet' else ('amay' if d['slug']=='amay-studio' else 'clean'))
 ig='https://www.instagram.com/'+d['instagram']+'/'
 photoBadge=lambda f: ('Ilustrativa' if f in d.get('illustrativeImages',[]) else d.get('realPhotoBadge','Foto do espaço')) if 'illustrativeImages' in d else ('Ilustrativa' if tone=='pet' else 'Perfil oficial')
 logo=f'<div class="logo-box {tone}-logo"><img src="{asset(d["logo"])}" alt="Logomarca {name}"></div><span>{name}<small>{area}</small></span>'
 benefits=''.join(f'<div class="benefit">{icons[i]}<div><strong>{e(n)}</strong><p>{e(t)}</p></div></div>' for i,(n,t) in enumerate(d['highlights']))
 services=''.join(f'<article class="service"><figure><img src="{asset(img)}" alt="{e(n)}" loading="lazy"><span class="photo-badge">{photoBadge(img)}</span></figure><div class="content"><h3>{e(n)}</h3><p>{e(t)}</p><a href="{a("Olá! Gostaria de informações sobre "+n+".")}" target="_blank" rel="noopener">Tenho interesse {wa_icon}</a></div></article>' for n,t,img in d['services'])
 steps=''.join(f'<div class="step"><span class="number">{i+1}</span><strong>{e(n)}</strong><p>{e(t)}</p></div>' for i,(n,t) in enumerate(d['steps']))
 gallery=''.join(f'<figure><a href="{asset(img)}" target="_blank" rel="noopener"><img src="{asset(img)}" alt="{e(n)}" loading="lazy"><figcaption>{e(n)}<small>{e(c)}</small></figcaption></a></figure>' for img,n,c in d['gallery'])
 faqs=''.join(f'<details><summary>{e(q)}</summary><p>{e(ans)}</p></details>' for q,ans in d['faq'])
 extraContacts=''.join(f'<a class="btn outline" href="{e(url)}" target="_blank" rel="noopener">{e(label)}</a>' for label,url in d.get('extraContacts',[]))
 options=''.join(f'<option>{e(n)}</option>' for n,t,img in d['services'])
 maps='https://www.google.com/maps/search/?api=1&query='+quote(d['map'])
 notice=d.get('photoNotice', 'Imagens ilustrativas de serviços e produtos.' if tone=='pet' else 'Imagens publicadas no Instagram da empresa.')
 share_tags=''
 if share:=d.get('share'):
  url='https://alexandrefeio.com.br/'+d['slug']; image='https://alexandrefeio.com.br'+asset(share['image'])
  tags=[
   ('property','og:type','website'),('property','og:locale','pt_BR'),('property','og:site_name',d['name']),
   ('property','og:title',share['title']),('property','og:description',share['description']),('property','og:url',url),
   ('property','og:image',image),('property','og:image:secure_url',image),('property','og:image:type',share['imageType']),
   ('property','og:image:width',str(share['imageWidth'])),('property','og:image:height',str(share['imageHeight'])),
   ('property','og:image:alt',share['imageAlt']),('name','twitter:card','summary_large_image'),
   ('name','twitter:title',share['title']),('name','twitter:description',share['description']),
   ('name','twitter:image',image),('name','twitter:image:alt',share['imageAlt'])]
  share_tags=''.join(f'<meta {attr}="{key}" content="{e(val)}">' for attr,key,val in tags)
 content=f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="description" content="{e(d['intro'])}">{share_tags}<title>{name} · {e(d['label'])}</title><link rel="stylesheet" href="/prospectos/styles.css"><style>:root{{--color:{d['color']};--dark:{d['dark']};--accent:{d['accent']};--light:{d['light']};--ink:{d['ink']}}}</style></head><body class="{tone}-tone">
<div class="top"><div class="wrap"><span>{area}</span><a href="{ig}" target="_blank" rel="noopener">Instagram · @{e(d['instagram'])}</a></div></div>
<header class="header"><div class="wrap navigation"><a class="brand" href="#inicio">{logo}</a><nav aria-label="Menu principal"><a href="#servicos">Serviços</a><a href="#sobre">Sobre</a><a href="#galeria">Galeria</a><a href="#duvidas">Dúvidas</a><a class="btn" href="{a('Olá! Gostaria de mais informações.')}" target="_blank" rel="noopener">{wa_icon} WhatsApp</a></nav></div></header>
<main id="inicio"><section class="hero"><div class="wrap hero-grid"><div class="hero-copy"><span class="eyebrow">{e(d['label'])}</span><h1>{e(d['headline'])}</h1><p>{e(d['intro'])}</p><div class="actions"><a class="btn accent" href="{a('Olá! Gostaria de mais informações.')}" target="_blank" rel="noopener">{wa_icon}{cta}</a><a class="btn outline" href="#servicos">Explorar serviços</a></div><div class="small-location">{area}</div></div><figure class="hero-media"><img src="{asset(d['hero'])}" alt="{e(d['heroAlt'])}" fetchpriority="high"><figcaption>{e(d['photoNote'])}</figcaption></figure></div></section>
<section class="benefits" aria-label="Destaques"><div class="wrap benefit-grid">{benefits}</div></section>
<section class="section wrap" id="servicos"><div class="section-title"><div><span class="eyebrow">Nossos serviços</span><h2>Encontre o atendimento certo.</h2></div><p>Escolha o serviço para saber mais e consulte diretamente os detalhes, disponibilidade e valores com a equipe.</p></div><div class="service-grid">{services}</div></section>
<section class="section about" id="sobre"><div class="wrap about-grid"><figure><img src="{asset(d['aboutImage'])}" alt="{e(d['aboutCaption'])}" loading="lazy"><figcaption>{e(d['aboutCaption'])}</figcaption></figure><div class="about-copy"><span class="eyebrow">Conheça {name}</span><h2>{e(d['aboutTitle'])}</h2><p>{e(d['about'])}</p><div class="tagline">{e(d['tagline'])}</div><a class="btn" href="{ig}" target="_blank" rel="noopener">Conhecer o Instagram</a></div></div></section>
<section class="section wrap"><div class="section-title"><div><span class="eyebrow">É simples</span><h2>Seu atendimento começa aqui.</h2></div><p>Em três passos, converse e combine o serviço sem burocracia.</p></div><div class="steps">{steps}</div></section>
<section class="section gallery" id="galeria"><div class="wrap"><div class="section-title"><div><span class="eyebrow">Veja de perto</span><h2>{e(d['galleryTitle'])}</h2></div><p>Explore as imagens e conheça as possibilidades. Toque em uma foto para ampliar.</p></div><div class="gallery-grid">{gallery}</div></div></section>
<section class="section wrap" id="duvidas"><div class="faq-grid"><div><span class="eyebrow">Perguntas frequentes</span><h2>Antes de agendar</h2><p>Confira as principais dúvidas. Se precisar, fale diretamente com a equipe.</p></div><div class="faq-list">{faqs}</div></div></section>
<section class="section contact" id="contato"><div class="wrap contact-grid"><div><span class="eyebrow">Fale com a gente</span><h2>{cta} de forma rápida.</h2><p>Conte o que precisa. A equipe poderá orientar sobre disponibilidade, serviços e valores.</p><div class="location"><strong>Localização / atendimento</strong>{e(d['location'])}<br><a href="{maps}" target="_blank" rel="noopener">Ver no mapa</a></div><a class="btn accent" href="{wa}" target="_blank" rel="noopener">{wa_icon} Abrir WhatsApp</a>{extraContacts}</div><form class="form" id="contact-form"><h3>Como podemos ajudar?</h3><label for="name">Seu nome</label><input id="name" autocomplete="given-name" placeholder="Como podemos chamar você?"><label for="service">Serviço de interesse</label><select id="service" required><option value="">Escolha o atendimento</option>{options}</select><label for="details">Detalhes (opcional)</label><textarea id="details" placeholder="Informe a data, bairro ou detalhes que ajudam no atendimento"></textarea><button class="btn" type="submit">{wa_icon} Continuar no WhatsApp</button><small>As informações não são armazenadas; uma mensagem será aberta no seu WhatsApp para revisão e envio.</small></form></div></section></main>
<footer class="footer"><div class="wrap"><div class="footer-grid"><a class="brand" href="#inicio">{logo}</a><a href="{ig}" target="_blank" rel="noopener">@{e(d['instagram'])}</a><a href="{wa}" target="_blank" rel="noopener">WhatsApp</a></div><div class="fine">{name} · {area} · {notice}</div></div></footer>
<a class="float" href="{wa}" target="_blank" rel="noopener" aria-label="Fale pelo WhatsApp">{wa_icon} {cta}</a>
<script>document.getElementById('contact-form').addEventListener('submit',function(event){{event.preventDefault();const n=document.getElementById('name').value.trim();const s=document.getElementById('service').value;const d=document.getElementById('details').value.trim();window.open('{wa}?text='+encodeURIComponent('Olá! '+(n?'Meu nome é '+n+'. ':'')+'Gostaria de informações sobre '+s+'. '+d),'_blank','noopener,noreferrer');}})</script></body></html>'''
 if d.get('premium'):
  content=render_premium(d,share_tags)
 (dist/(d['slug']+'.html')).write_text(content)
 print(d['slug']+' OK')
