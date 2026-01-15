<script lang="ts">
import { defineComponent } from 'vue'
import { useColorMode } from '@vueuse/core'

export default defineComponent({
  name: 'App',
  mounted() {
    const colorMode = useColorMode()
    colorMode.value =  'light'
  }
})
</script>

<template>
  <UApp>
    <RouterView />
  </UApp>
</template>

<style scoped></style>