export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getPetDisplayName(customPet) {
  return customPet?.name ? customPet.name : 'QQ';
}

export function createLivingActions(ctx) {
  return [
    {
      id: 'feed',
      label: '🍖 餵食',
      onClick: () => {
        ctx.showSubMenu([
          { label: '🥣 吃飼料', onClick: () => ctx.doFeed('飼料') },
          { label: '🍗 吃雞肉', onClick: () => ctx.doFeed('雞肉') },
          { label: '🥫 吃罐頭', onClick: () => ctx.doFeed('罐頭') }
        ]);
      }
    },
    { id: 'water', label: '💧 喝水', onClick: () => ctx.doDrink() },
    {
      id: 'pet',
      label: '🤍 撫摸',
      onClick: () => {
        ctx.showSubMenu([
          { label: '✨ 摸摸頭', onClick: () => ctx.doPet('head') },
          { label: '🥰 摸摸肚子', onClick: () => ctx.doPet('belly') }
        ]);
      }
    },
    { id: 'accompany', label: '🛋️ 陪伴', onClick: () => ctx.doAccompany() },
    { id: 'park', label: '🌳 去公園', primary: true, onClick: () => ctx.goToScene('park') },
    { id: 'memory', label: '📷 回憶角落', onClick: () => ctx.openMemory() }
  ];
}

export function createParkActions(ctx) {
  return [
    { id: 'walk', label: '🐾 散步', onClick: () => ctx.doWalk() },
    { id: 'ball', label: '⚽ 拋接球', onClick: () => ctx.doPlayBall() },
    { id: 'home', label: '🏠 回家', primary: true, onClick: () => ctx.goToScene('living') },
    { id: 'memory', label: '📷 回憶角落', onClick: () => ctx.openMemory() }
  ];
}
