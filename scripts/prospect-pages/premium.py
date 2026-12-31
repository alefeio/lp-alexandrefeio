import html
from urllib.parse import quote

def render(d, share_tags):
 e=lambda value: html.escape(str(value),quote=True)
 name=e(d['name']); area=e(d['area']); intro=e(d['intro'])
 asset=lambda f:'/prospectos/assets/'+e(f)
 wa='https://wa.me/'+e(d['whatsapp'])
 watext=lambda value:wa+'?text='+quote(value)
 ig='https://www.instagram.com/'+e(d['instagram'])+'/'
 canonical='https://alexandrefeio.com.br/'+e(d['slug'])
 data=d.get('premium',{})
 # The premium template displays real company photography only. In the absence
 # of a verified photo, preserve the service as a clean, text-led card.
 illustrative=set(d.get('illustrativeImages',[]))
 verified=set(data.get('verifiedImages',[]))
 def real(f): return bool(f) and f in verified and f not in illustrative
 def photo(f,alt,klass='',extra=''):
  return f'<img class="{klass}" src="{asset(f)}" alt="{e(alt)}" {extra}>' if real(f) else ''
 def nav(link,text): return f'<a href="{link}">{text}</a>'
 logo=photo(d['logo'],f'Logomarca {d["name"]}','logo')
 services=''.join(f'''<article class="service-card">{f'<div class="service-photo">{photo(img,n,extra="loading=lazy decoding=async")}</div>' if real(img) else ''}<div class="service-copy"><h3>{e(n)}</h3><p>{e(t)}</p><a class="service-link" href="#orcamento" data-service="{e(n)}">Pedir orçamento<span aria-hidden="true">↗</span></a></div></article>''' for n,t,img in d['services'])
 gallery=''.join(f'''<figure><a href="{asset(img)}" data-gallery="{e(n)}" target="_blank" rel="noopener" aria-label="Ampliar: {e(n)}">{photo(img,n,extra="loading=lazy decoding=async")}<span class="gallery-zoom" aria-hidden="true">+</span></a><figcaption>{e(n)}</figcaption></figure>''' for img,n,c in d['gallery'] if real(img))
 faqs=''.join(f'<details><summary>{e(q)}<span aria-hidden="true">+</span></summary><p>{e(ans)}</p></details>' for q,ans in d['faq'])
 highlights=''.join(f'<article><span class="highlight-dot" aria-hidden="true"></span><div><strong>{e(n)}</strong><p>{e(t)}</p></div></article>' for n,t in d['highlights'])
 options=''.join(f'<option>{e(n)}</option>' for n,t,img in d['services'])
 steps=''.join(f'<article><span class="step-no" aria-hidden="true">0{i+1}</span><h3>{e(n)}</h3><p>{e(t)}</p></article>' for i,(n,t) in enumerate(d['steps']))
 maps='https://www.google.com/maps/search/?api=1&query='+quote(d['map'])
 wa_icon='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 11.5a8.5 8.5 0 0 1-12.6 7.45L3 20l1.03-4.32A8.5 8.5 0 1 1 20 11.5Z" stroke="currentColor" stroke-width="2"/><path d="M8.2 7.7c.4 4 2.1 5.9 6 7.1l1.5-1.7-2.5-1.2-.9 1a6 6 0 0 1-2.6-2.6l.9-.9-1.2-2.6-1.2.9Z" fill="currentColor"/></svg>'
 direct=watext("Olá! Gostaria de informações sobre os serviços.")
 hero=photo(d['hero'],data.get('heroAlt',d['heroAlt']),'hero-image','fetchpriority="high"')
 about=photo(d['aboutImage'],data.get('aboutAlt',d['aboutCaption']),'about-image','loading="lazy" decoding="async"')
 gallery_section=f'''<section class="gallery section" id="galeria"><div class="shell"><div class="section-heading"><div><span class="kicker">Inspirações</span><h2>{e(d['galleryTitle'])}</h2></div><p>Toque nas fotos para conhecer de perto cada detalhe.</p></div><div class="gallery-grid">{gallery}</div></div></section>''' if gallery else ''
 return f'''<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow">
<meta name="description" content="{intro}">{share_tags}
<title>{name} | {e(data.get('pageTitle',d['label']))}</title>
<link rel="stylesheet" href="/prospectos/premium.css">
<script src="/prospectos/premium.js" defer></script>
<style>:root{{--color:{d['color']};--dark:{d['dark']};--accent:{d['accent']};--light:{d['light']};--ink:{d['ink']}}}</style>
</head><body class="premium-prospect {e(d.get('tone','premium'))}-premium" data-business="{name}" data-whatsapp="{wa}" data-url="{canonical}">
<a class="skip" href="#inicio">Ir para o conteúdo</a>
<header class="site-header"><div class="shell nav">
 <a class="brand" href="#inicio">{logo}<span>{name}<small>{area}</small></span></a>
 <nav aria-label="Navegação principal">{nav('#servicos','Serviços')}{nav('#galeria','Galeria') if gallery else ''}{nav('#duvidas','Dúvidas')}</nav>
 <a class="button primary header-cta" href="#orcamento">{wa_icon}<span>Orçamento</span></a>
</div></header>
<main id="inicio">
<section class="hero"><div class="shell hero-grid">
<div class="hero-copy"><span class="kicker">{e(d['label'])}</span><h1>{e(d['headline'])}</h1><p>{intro}</p>
<div class="action-row"><a class="button primary" href="#orcamento">{wa_icon}{e(d['cta'])}</a><a class="button subtle" href="{'#galeria' if gallery else '#servicos'}">{e(data.get('galleryCta','Ver fotos')) if gallery else 'Ver serviços'} <span aria-hidden="true">↗</span></a></div>
<small class="hero-detail"><span aria-hidden="true"></span> Atendimento em {area} · Consulte sua data</small></div>
{f'<figure class="hero-media">{hero}</figure>' if hero else ''}
</div></section>
<section class="highlights"><div class="shell highlights-grid">{highlights}</div></section>
<section class="shell section" id="servicos">
<div class="section-heading"><div><span class="kicker">O que oferecemos</span><h2>{e(data.get('serviceTitle','Nossos serviços'))}</h2></div><p>{e(data.get('serviceIntro','Conheça as opções e consulte o atendimento para sua ocasião.'))}</p></div><div class="services">{services}</div></section>
<section class="quote section" id="orcamento"><div class="shell quote-grid">
<div class="quote-copy"><span class="kicker">Vamos conversar</span><h2>{e(data.get('quoteTitle','Faça seu orçamento de forma simples.'))}</h2><p>{e(data.get('quoteIntro','Escolha o serviço e conte o que está planejando. Monte sua mensagem em segundos e converse com a equipe pelo WhatsApp.'))}</p><ol class="quote-steps"><li>Escolha o serviço</li><li>Revise sua mensagem</li><li>Envie pelo WhatsApp</li></ol>
<div class="direct-chat"><strong>Prefere conversar direto?</strong><a href="{direct}" class="plain-link" target="_blank" rel="noopener">{wa_icon} Abrir WhatsApp <span aria-hidden="true">↗</span></a></div></div>
<div class="quote-panel"><div class="quote-head"><span class="pill">01 / 02</span><h3>Conte sua ideia</h3><p>Apenas o serviço é obrigatório.</p></div>
<form id="quote-form"><label for="service">Serviço desejado <span aria-hidden="true">*</span></label><select id="service" required><option value="">Selecione o serviço</option>{options}</select>
<div class="form-row"><div><label for="event-date">Data do evento <span>Opcional</span></label><input type="date" id="event-date"></div><div><label for="guest-count">Convidados <span>Opcional</span></label><input type="number" id="guest-count" min="1" step="1" max="100000" inputmode="numeric" placeholder="Ex.: 50"></div></div>
<label for="details">O que você tem em mente? <span>Opcional</span></label><textarea id="details" rows="3" maxlength="500" placeholder="Tema, cores, local ou detalhes que ajudem no orçamento"></textarea>
<button class="button primary prepare" type="submit" hidden>Preparar mensagem <span aria-hidden="true">→</span></button><noscript><a class="button primary" href="{direct}" target="_blank" rel="noopener">{wa_icon} Solicitar orçamento no WhatsApp</a></noscript>
</form>
<div id="review" hidden><div class="review-head"><span class="pill">02 / 02</span><h3>Revise antes de enviar</h3></div><label for="message">Sua mensagem (você pode editar)</label><textarea id="message" rows="6" maxlength="1800"></textarea><p class="review-note">Você decide quando enviar no WhatsApp. Nada é enviado automaticamente.</p><a class="button primary submit-message" id="send-message" href="{wa}" target="_blank" rel="noopener">{wa_icon} Continuar no WhatsApp</a><button class="text-button" type="button" id="back-to-form">Editar escolhas</button></div>
<small class="privacy">Nenhum dado é armazenado nesta página. Disponibilidade e valores são confirmados pela equipe.</small></div>
</div></section>
<section class="shell section" id="sobre"><div class="about-grid">{f'<figure class="about-media">{about}</figure>' if about else ''}<div class="about-copy"><span class="kicker">Conheça {name}</span><h2>{e(d['aboutTitle'])}</h2><p>{e(d['about'])}</p><p class="tagline">{e(d['tagline'])}</p><a class="plain-link" href="{ig}" target="_blank" rel="noopener">Ver Instagram <span aria-hidden="true">↗</span></a></div></div></section>
{gallery_section}
<section class="shell section how"><div class="section-heading"><div><span class="kicker">Do planejamento à celebração</span><h2>Como funciona</h2></div></div><div class="steps">{steps}</div></section>
<section class="faq section" id="duvidas"><div class="shell faq-grid"><div><span class="kicker">Perguntas frequentes</span><h2>Planeje com tranquilidade.</h2><p>A equipe está à disposição para conversar sobre seu evento.</p><a class="plain-link" href="#orcamento">Consultar orçamento <span aria-hidden="true">↗</span></a></div><div class="faq-list">{faqs}</div></div></section>
</main>
<footer class="footer"><div class="shell"><div class="footer-grid"><div><a class="brand" href="#inicio">{logo}<span>{name}<small>{area}</small></span></a><p>{e(d['location'])}</p></div><div class="footer-links"><a href="{ig}" target="_blank" rel="noopener">Instagram</a><a href="{maps}" target="_blank" rel="noopener">Ver localização</a><a href="{direct}" target="_blank" rel="noopener">WhatsApp</a><button type="button" id="share-page" hidden>Compartilhar página</button></div></div><div class="share-fallback" id="share-fallback" hidden><label for="share-url">Copie este link para compartilhar</label><input id="share-url" readonly value="{canonical}"><span id="share-status" role="status"></span></div><div class="fine">{name} · {area}</div></div></footer>
<dialog id="gallery-dialog" aria-label="Galeria de fotos"><div class="dialog-bar"><span id="image-count" aria-live="polite"></span><button type="button" id="close-gallery" aria-label="Fechar galeria">✕</button></div><div class="dialog-picture"><img id="gallery-image" alt=""></div><div class="dialog-controls"><button type="button" id="prev-image" aria-label="Foto anterior">←</button><p id="image-caption"></p><button type="button" id="next-image" aria-label="Próxima foto">→</button></div></dialog>
</body></html>
'''
