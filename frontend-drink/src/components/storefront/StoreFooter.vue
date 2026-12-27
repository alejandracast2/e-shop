<template>
  <footer class="site-footer">
    <div class="footer-grid">
      <section class="footer-brand">
        <p class="eyebrow">La Cantina</p>
        <h2>La selección de la casa</h2>
        <p>Explora nuestras bebidas y encuentra tu próxima botella.</p>
      </section>
      <section>
        <h3>Tienda</h3>
        <ul>
          <li><RouterLink to="/">Inicio</RouterLink></li>
          <li><RouterLink to="/products">Catálogo</RouterLink></li>
          <li><RouterLink to="/favorites">Favoritos</RouterLink></li>
        </ul>
      </section>
      <section>
        <h3>Mi cuenta</h3>
        <ul>
          <li><RouterLink to="/account">Mi perfil</RouterLink></li>
          <li><RouterLink to="/account/orders">Mis pedidos</RouterLink></li>
        </ul>
      </section>
    </div>
    <div class="footer-bottom">
      <span>La Cantina · <a href="/categorias/creditos.html" target="_blank" rel="noopener">Créditos de imágenes</a></span>
      <span>Venta exclusiva para mayores de edad · Consume con moderación</span>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  display: grid;
  gap: 18px;
  padding: 36px 0 10px;
  margin: 10px 20px 0;
}

.footer-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) repeat(2, minmax(180px, 0.75fr));
  gap: 24px;
  padding-top: 24px;
  border-top: 1px solid rgba(18, 16, 15, 0.08);
}

.eyebrow {
  margin: 0 0 12px;
  color: var(--text-brand);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

.footer-brand h2 {
  margin: 0;
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: 38px;
  letter-spacing: -0.05em;
}

.footer-brand p:last-child {
  margin: 14px 0 0;
  max-width: 48ch;
  color: var(--text-secondary);
  line-height: 1.7;
}

section h3 {
  margin: 0 0 14px;
  color: var(--text-primary);
  font-size: 13px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

ul {
  display: grid;
  gap: 10px;
  padding: 0;
  margin: 0;
  list-style: none;
}

li,
a {
  color: var(--text-secondary);
  text-decoration: none;
}

.footer-bottom {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 0 10px;
  color: var(--text-secondary);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

@media (max-width: 900px) {
  .site-footer { margin-inline:16px; padding-top:18px }
  .footer-brand h2 { font-size:29px }
  .site-footer a { display:inline-flex; align-items:center; min-height:42px }
  .site-footer ul { gap:0 }
  .footer-grid,
  .footer-bottom {
    grid-template-columns: 1fr;
  }

  .footer-bottom {
    flex-direction: column;
  }
}
</style>
