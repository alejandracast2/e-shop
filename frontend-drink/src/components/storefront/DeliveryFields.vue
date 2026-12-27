<script setup>
const form = defineModel({ required: true })
</script>

<template>
  <div class="delivery-fields">
    <label>Nombre de quien recibe
      <input v-model.trim="form.recipient" required maxlength="120" autocomplete="shipping name" />
    </label>
    <label>Teléfono
      <input v-model.trim="form.phone" type="tel" required maxlength="30" autocomplete="shipping tel"
        pattern="(\+?57[ ]?)?[0-9]{10}" title="Escribe 10 dígitos, con o sin el prefijo +57" placeholder="3001234567" />
    </label>
    <label>Departamento <input value="Santander" readonly /></label>
    <label>Ciudad
      <select v-model="form.city" required>
        <option disabled value="">Selecciona una ciudad</option>
        <option>Bucaramanga</option>
        <option>Floridablanca</option>
      </select>
    </label>
    <label class="wide">Dirección
      <input v-model.trim="form.address1" required maxlength="200" placeholder="Calle, carrera y número" autocomplete="shipping address-line1" />
    </label>
    <label>Barrio <input v-model.trim="form.neighborhood" required maxlength="100" /></label>
    <label>Complemento (opcional)
      <input v-model.trim="form.address2" maxlength="200" placeholder="Apartamento, torre o casa" autocomplete="shipping address-line2" />
    </label>
    <label>País <input value="Colombia" readonly /></label>
    <label>Código postal (opcional)
      <input v-model.trim="form.zip" maxlength="20" autocomplete="shipping postal-code" />
    </label>
    <label class="wide">Indicaciones de entrega (opcional)
      <input v-model.trim="form.instructions" maxlength="300" placeholder="Ej. Llamar al llegar a portería" />
    </label>
  </div>
</template>

<style scoped>
.delivery-fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px 12px; margin:18px 0; }
.wide { grid-column:1/-1; }
label { display:grid; gap:7px; font-size:13px; color:var(--text-secondary); min-width:0 }
input,select { box-sizing:border-box; min-width:0; width:100%; height:45px; border:1px solid #ccc8c4; border-radius:12px; padding:0 12px; background:white; color:var(--text-primary); font:inherit }
input:read-only { background:#f7f5f3 }
:focus-visible { outline:2px solid var(--wine) }
@media(max-width:560px){.delivery-fields { grid-template-columns:1fr }}
</style>
