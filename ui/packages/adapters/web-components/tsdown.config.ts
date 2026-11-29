import { defineXihanPackage } from '@xihan-ui/build'

export default defineXihanPackage({
  entry: {
    index: 'src/index.ts',
    define: 'src/define.ts',
    backgrounds: 'src/backgrounds.ts',
    locale: 'src/locale.ts',
    services: 'src/services.ts',
    sound: 'src/sound.ts',
    authoring: 'src/authoring.ts',
  },
})
