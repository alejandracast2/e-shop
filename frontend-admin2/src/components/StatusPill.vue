<script setup>
import { statusLabel } from '@/utils/status'
defineProps({ value:String })
</script>
<template><span class="pill" :data-state="value">{{ statusLabel(value) }}</span></template>
<style scoped>
:is([data-state=paid],[data-state=active],[data-state=confirmed],[data-state=fulfilled],[data-state=delivered]) { color:#086040; background:#e4f6ee }
:is([data-state=pending_payment],[data-state=pending],[data-state=submitted],[data-state=partial]) { color:#845000; background:#fff1c9 }
:is([data-state=failed],[data-state=cancelled],[data-state=rejected]) { color:#a12b35; background:#ffebed }
:is([data-state=processing],[data-state=shipped]) { color:#124898; background:#e5efff }
</style>
