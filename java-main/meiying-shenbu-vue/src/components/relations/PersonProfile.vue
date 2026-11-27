<template>
  <div v-if="profile" class="profile">
    <h4 class="p-title">人物档案 <small>PERSONAL FILE</small></h4>
    <dl class="p-grid">
      <div><dt>籍贯</dt><dd>{{ profile.origin }}</dd></div>
      <div><dt>现居</dt><dd>{{ profile.residence }}</dd></div>
      <div><dt>营生</dt><dd>{{ profile.occupation }}</dd></div>
      <div><dt>年岁</dt><dd>{{ profile.age }}</dd></div>
    </dl>
    <ul class="p-traits">
      <li v-for="(t, i) in profile.traits" :key="i">{{ t }}</li>
    </ul>
  </div>
</template>

<script setup>
defineProps({
  profile: { type: Object, default: null }
})
</script>

<style scoped>
.profile {
  margin: 14px 0 4px; padding: 13px 14px;
  border: 1px solid rgba(216, 176, 106, 0.2);
  border-left: 2px solid var(--cinnabar);
  border-radius: 4px;
  background: linear-gradient(140deg, rgba(216, 176, 106, 0.06), rgba(7, 9, 15, 0.18));
}
.p-title {
  margin: 0 0 11px; font-size: 12px; font-weight: 400; letter-spacing: 2px;
  color: var(--gold);
}
.p-title small {
  margin-left: 6px; font-size: 9px; letter-spacing: 1px;
  color: rgba(216, 176, 106, 0.4);
}
.p-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 12px; margin: 0; }
.p-grid > div { min-width: 0; }
.p-grid dt {
  font-size: 10px; letter-spacing: 1px; color: rgba(143, 179, 217, 0.6);
  margin-bottom: 3px;
}
.p-grid dd {
  margin: 0; font-size: 11.5px; line-height: 1.6; color: rgba(232, 226, 212, 0.86);
  word-break: break-all;
}
.p-traits {
  margin: 12px 0 0; padding: 10px 0 0; list-style: none;
  border-top: 1px dashed rgba(216, 176, 106, 0.16);
}
.p-traits li {
  position: relative; padding-left: 12px; margin-bottom: 5px;
  font-size: 11px; line-height: 1.6; color: rgba(232, 226, 212, 0.55);
}
.p-traits li::before {
  content: ""; position: absolute; left: 1px; top: 8px;
  width: 4px; height: 4px; border-radius: 50%; background: rgba(216, 176, 106, 0.55);
}
</style>
