(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const business = document.body.dataset.business;
  const whatsapp = document.body.dataset.whatsapp;
  const canonical = document.body.dataset.url;
  const form = $('quote-form');
  const service = $('service');
  const eventDate = $('event-date');
  const guestCount = $('guest-count');
  const details = $('details');
  const review = $('review');
  const message = $('message');
  const send = $('send-message');
  const back = $('back-to-form');
  const quoteHead = document.querySelector('.quote-head');
  const prepare = form?.querySelector('.prepare');
  if (form && service && eventDate && guestCount && details && review && message && send && back && prepare && quoteHead && whatsapp) {
    const updateLink = () => {
      const value = message.value.trim();
      if (!value) {
        send.removeAttribute('href');
        send.setAttribute('aria-disabled', 'true');
        return;
      }
      send.href = whatsapp + '?text=' + encodeURIComponent(value);
      send.removeAttribute('aria-disabled');
    };
    const openForm = (focus = true) => {
      review.hidden = true;
      quoteHead.hidden = false;
      form.hidden = false;
      if (focus) service.focus({ preventScroll: true });
    };
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const parts = ['Olá! Gostaria de um orçamento com a ' + business + '.', 'Serviço: ' + service.value];
      if (eventDate.value) {
        const [year, month, day] = eventDate.value.split('-');
        parts.push('Data do evento: ' + day + '/' + month + '/' + year);
      }
      if (guestCount.value) parts.push('Convidados: ' + guestCount.value);
      if (details.value.trim()) parts.push('Detalhes: ' + details.value.trim());
      message.value = parts.join('\n');
      updateLink();
      form.hidden = true;
      quoteHead.hidden = true;
      review.hidden = false;
      message.focus({ preventScroll: true });
      review.scrollIntoView({ block: 'nearest' });
    });
    message.addEventListener('input', updateLink);
    send.addEventListener('click', (event) => {
      if (!message.value.trim()) event.preventDefault();
    });
    back.addEventListener('click', () => openForm());
    document.querySelectorAll('[data-service]').forEach(link => {
      link.addEventListener('click', () => {
        const selected = link.dataset.service;
        if (Array.from(service.options).some(option => option.value === selected)) {
          service.value = selected;
          openForm();
        }
      });
    });
    // Only reveal the adapted interaction once event handlers are attached.
    prepare.hidden = false;
  }

  const dialog = $('gallery-dialog');
  const links = Array.from(document.querySelectorAll('[data-gallery]'));
  if (dialog && typeof dialog.showModal === 'function' && links.length) {
    const picture = $('gallery-image'), caption = $('image-caption'), count = $('image-count');
    const previous = $('prev-image'), next = $('next-image'), close = $('close-gallery');
    if (picture && caption && count && previous && next && close) {
      let index = 0;
      let opener = null;
      const show = (to) => {
        index = (to + links.length) % links.length;
        const link = links[index];
        picture.src = link.href;
        picture.alt = link.querySelector('img')?.alt || link.dataset.gallery;
        caption.textContent = link.dataset.gallery;
        count.textContent = (index + 1) + ' / ' + links.length;
      };
      links.forEach((link, i) => link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        opener = link;
        show(i);
        dialog.showModal();
        close.focus();
      }));
      close.addEventListener('click', () => dialog.close());
      previous.addEventListener('click', () => show(index - 1));
      next.addEventListener('click', () => show(index + 1));
      previous.hidden = next.hidden = links.length < 2;
      dialog.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') { event.preventDefault(); show(index + 1); }
        else if (event.key === 'ArrowLeft') { event.preventDefault(); show(index - 1); }
      });
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
          const box = dialog.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
        }
      });
      dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
    }
  }
  const share = $('share-page'), fallback = $('share-fallback'), shareUrl = $('share-url'), status = $('share-status');
  if (share && fallback && shareUrl && status && canonical) {
    const copyOrSelect = async () => {
      fallback.hidden = false;
      shareUrl.value = canonical;
      try {
        await navigator.clipboard.writeText(canonical);
        status.textContent = 'Link copiado.';
      } catch {
        status.textContent = 'Selecione o link e copie.';
      }
      shareUrl.focus({ preventScroll: true });
      shareUrl.select();
    };
    share.addEventListener('click', async () => {
      const payload = { title: business, url: canonical };
      if (navigator.share && (!navigator.canShare || navigator.canShare(payload))) {
        try {
          await navigator.share(payload);
          return;
        } catch (error) {
          if (error?.name === 'AbortError') return;
        }
      }
      await copyOrSelect();
    });
    share.hidden = false;
  }
})();
