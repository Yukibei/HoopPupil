<template>
  <section id="landing-feedback" class="preview-community" aria-labelledby="community-title">
    <div class="community-intro preview-container">
      <p class="community-eyebrow">THE COURTSIDE COMMUNITY</p>
      <h2 id="community-title" class="community-title">
        <span data-ball-flow>好球，</span><span data-ball-flow>值得一起聊。</span>
      </h2>
      <p class="community-manifesto" data-ball-flow>有些话题，要等走下球场才真正开始。一段反复回看的练习，一个各有看法的回合，还有那些舍不得结束的篮球日常。把你的发现与疑问放在这里，让另一种视角接住它，也让同一份热爱继续往前。</p>
      <p class="community-intro-english" lang="en" data-ball-avoid>Different courts. Different stories. The same love for the game.</p>
    </div>
    <div class="community-stories preview-container">
      <article class="community-story is-court" data-ball-avoid>
        <button class="community-image" type="button" aria-label="登录社区，分享球场日常" @click="emit('get-started')">
          <img src="/index-gallery/b09f636362450a9addf5862467d7c9db.jpg" alt="篮球场上的篮筐，记录练习和球场日常" loading="lazy" />
          <span class="community-image-link"><TopRight aria-hidden="true" /></span>
        </button>
        <div class="community-story-copy">
          <p class="community-eyebrow">LIFE ON COURT</p>
          <h3>今天的球场，<br />有什么新故事？</h3>
          <p class="community-story-description">今天终于找到舒服的出手节奏，还是又在同一个位置投丢了几次？晒一段练习，分享一种方法，也聊聊还没解决的问题。训练中的小发现、傍晚的球场和一起加练的人，都可以成为故事的开始。那些细小的改变，值得有人认真听。</p>
          <p class="community-story-english" lang="en">Small changes. Stories worth sharing.</p>
        </div>
      </article>
      <article class="community-story is-conversation" data-ball-avoid>
        <div class="community-story-copy">
          <p class="community-eyebrow">BEYOND THE HIGHLIGHTS</p>
          <h3>一个回合，<br />可以聊一整晚。</h3>
          <p class="community-story-description">最后一攻该自己出手，还是再多传一次？同一个回合，从不同的位置看，会有不同的答案。把你注意到的细节摆出来，聊选择，也聊配合。一次有来有回的讨论，可能就是下一次比赛里，多看见的一条路线。</p>
          <p class="community-story-english" lang="en">Another angle. A whole new conversation.</p>
        </div>
        <button class="community-image" type="button" aria-label="登录社区，讨论比赛回合" @click="emit('get-started')">
          <img src="/index-gallery/a57141166001ce4a637b750e4e8b1243.jpg" alt="篮球比赛中的攻防回合，分享不同的比赛视角" loading="lazy" />
          <span class="community-image-link"><TopRight aria-hidden="true" /></span>
        </button>
      </article>
    </div>
    <div class="community-invitation preview-container">
      <p class="community-closing" data-ball-flow>场上见，也在这里见。</p>
      <p class="community-invitation-copy" data-ball-avoid>把今天的练习讲给懂的人听，再带着新的想法走回球场。<span lang="en">Keep playing. Keep the conversation going.</span></p>
      <button class="community-join" data-ball-avoid type="button" @click="emit('get-started')">
        去社区，接着聊 <TopRight aria-hidden="true" />
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { TopRight } from "@element-plus/icons-vue";
const emit = defineEmits<{ (event: "get-started"): void }>();
</script>
