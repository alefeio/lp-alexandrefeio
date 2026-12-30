import json,html,pathlib,shutil
from urllib.parse import quote
root=pathlib.Path(__file__).resolve().parent
dist=root.parent.parent/'public'/'prospectos'; dist.mkdir(exist_ok=True)
for x in ('assets',):
 if (dist/x).exists(): shutil.rmtree(dist/x)
 shutil.copytree(root/x,dist/x)
shutil.copy(root/'styles.css',dist/'styles.css')
(dist/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
(dist/'index.html').write_text('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex,nofollow"><title>Apresentações comerciais | Alexandre Feio</title><body style="font-family:Arial;max-width:640px;margin:15vh auto;padding:24px"><h1>Apresentações comerciais</h1><p>Utilize o link fornecido por Alexandre Feio para conhecer a proposta da sua empresa.</p><a href="https://alexandrefeio.com.br">Conhecer Alexandre Feio</a></body></html>')
for d in json.loads((root/'prospects.json').read_text()):
 e=lambda x:html.escape(x,quote=True)
 wa='https://wa.me/'+d['whatsapp']
 a=lambda message:wa+'?text='+quote(message)
 cards=''.join(f'<article class="card"><span class="card-index">✓</span><strong>{e(n)}</strong><p>{e(t)}</p><a href="{a("Olá! Gostaria de informações sobre "+n+".")}" target="_blank" rel="noopener">Tenho interesse</a></article>' for n,t in d['services'])
 options=''.join(f'<option>{e(n)}</option>' for n,t in d['services'])
 content=f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="description" content="{e(d['intro'])}"><title>{e(d['name'])} · {e(d['label'])}</title><link rel="stylesheet" href="/prospectos/styles.css"><style>:root{{--brand:{d['color']};--accent:{d['accent']};--bg:{d['bg']}}}</style></head><body>
<div class="top">Proposta de site criada por Alexandre Feio · layout para avaliação</div><header class="wrap header"><div class="mark">{e(d['name'])}<small>{e(d['area'])}</small></div><nav><a href="#servicos">Serviços</a><a href="#contato">Contato</a><a class="btn" href="{wa}" target="_blank" rel="noopener">WhatsApp</a></nav></header>
<main><section class="hero"><div class="wrap hero-grid"><div><span class="eyebrow">{e(d['label'])}</span><h1>{e(d['headline'])}</h1><p>{e(d['intro'])}</p><a class="btn" href="{a('Olá! Gostaria de mais informações.')}" target="_blank" rel="noopener">{e(d['cta'])}</a><div class="pill">{e(d['area'])}</div></div><figure class="hero-media {'photo' if d['image'].endswith('.webp') else ''}"><img src="/prospectos/assets/{d['image']}" alt="{e(d['alt'])}"><figcaption>Imagem ilustrativa</figcaption></figure></div></section>
<section class="section wrap" id="servicos"><span class="eyebrow">Conheça nossos serviços</span><h2>Encontre o atendimento que você precisa.</h2><div class="cards">{cards}</div></section>
<section class="section wrap" id="contato"><div class="call"><div><span class="eyebrow">Vamos conversar?</span><h2>{e(d['cta'])} sem complicação.</h2><p>Escolha o serviço e fale diretamente com a equipe pelo WhatsApp.</p><p><b>Localização:</b> {e(d['location'])}</p><a href="https://www.instagram.com/{d['instagram']}/" target="_blank" rel="noopener">Conheça nosso Instagram</a></div><form class="form" id="contact-form"><label for="name">Seu nome</label><input id="name" placeholder="Como podemos chamar você?"><label for="service">Serviço de interesse</label><select id="service" required><option value="">Escolha um serviço</option>{options}</select><button class="btn" type="submit">Continuar pelo WhatsApp</button><small>As informações não são armazenadas; o WhatsApp será aberto para você revisar e enviar a mensagem.</small></form></div><p class="notice">Apresentação conceitual, não é o site oficial da empresa. Informações e imagens definitivas serão ajustadas com a equipe.</p></section></main><footer><div class="wrap foot"><span>{e(d['name'])} · {e(d['area'])}</span><a href="https://www.instagram.com/{d['instagram']}/" target="_blank" rel="noopener">@{e(d['instagram'])}</a><a href="https://alexandrefeio.com.br">Proposta de Alexandre Feio</a></div></footer>
<div class="bar"><a class="btn" href="{wa}" target="_blank" rel="noopener">{e(d['cta'])} · WhatsApp</a></div><script>document.getElementById('contact-form').addEventListener('submit',function(event){{event.preventDefault();const n=document.getElementById('name').value.trim();const s=document.getElementById('service').value;window.open('{wa}?text='+encodeURIComponent('Olá! '+(n?'Meu nome é '+n+'. ':'')+'Gostaria de informações sobre '+s+'.'),'_blank','noopener,noreferrer');}})</script></body></html>'''
 (dist/(d['slug']+'.html')).write_text(content)
 print(d['slug']+' OK')
