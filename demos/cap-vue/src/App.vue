<template>
  <ion-app>
    <ion-header>
      <ion-toolbar>
        <ion-title class="ion-text-center">Approov Vue</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-grid style="height: 100%">
        <ion-row
            class="ion-justify-content-center ion-align-items-center"
            style="height: calc(100% - 80px); flex-direction: column"
        >
          <div class="ion-text-center">
            <img :src="imageUrl">
            <ion-spinner v-if="isLoading" name="crescent"></ion-spinner>
            <p>{{ message }}</p>
          </div>
        </ion-row>
        <ion-row>
          <ion-col>
            <div class="button__container">
              <ion-button class="button__container--hello" @click="onHelloClick()">Hello</ion-button>
              <ion-button class="button__container--shape" @click="onShapeClick()">Shape</ion-button>
            </div>
          </ion-col>
        </ion-row>
      </ion-grid>
    </ion-content>
  </ion-app>
</template>

<style scoped>
.button__container {
  margin: 0 50px;
}

.button__container--shape {
  float: right;
}
</style>

<script lang="ts">
import {
  IonApp,
  IonCol,
  IonContent,
  IonGrid,
  IonRow,
  IonTitle,
  IonToolbar,
  IonHeader
} from '@ionic/vue';
import {defineComponent} from 'vue';
import { startRequest, subscribe } from './shapes/requests.js';

// COMMENT WHEN USING APPROOV
import { HTTP, HTTPResponse } from '@awesome-cordova-plugins/http';

// UNCOMMENT WHEN USING APPROOV
//import { HTTP, HTTPResponse } from '@awesome-cordova-plugins/approov-advanced-http';

const HOST = 'https://shapes.approov.io';
const imageBaseUrl = './assets/';
const imageExtension = 'png';

// ChANGE TO v3 FOR APPROOV API PROTECTION; SHOULD BE v1 OTHERWISE
const VERSION = 'v1' as string;

const HELLO_URL = `${HOST}/hello`;
const SHAPE_URL = `${HOST}/${VERSION}/shapes`;

// COMMENT IF USING APPOROV WITH SECRETS PROTECTION
const API_KEY = `yXClypapWNHIifHUWmBIyPFAm`;

// UNCOMMENT IF USING APPOROV WITH SECRETS PROTECTION
//const API_KEY = `shapes_api_key_placeholder`;

// Sent on every request, so the Shapes API can count each quickstart
const QUICKSTART_ID = 'quickstart-ionic-advancedhttp/cap-vue';

// The headers for both requests. Hello does not need the API key to pass, but
// the API uses it to count the first step of the quickstart.
function requestHeaders(): { [name: string]: string } {
  return {'Api-Key': API_KEY, 'X-Approov-Quickstart': QUICKSTART_ID};
}

// Sends one GET request. done gets what the plugin passes to its success or
// failure callback. Returns the plugin's request ID.
function sendRequest(url: string, done: (response: HTTPResponse) => void): string {
  return HTTP.getSync(url, {}, requestHeaders(), done, done);
}

// Stops a request that timed out
function abortRequest(requestId: string) {
  HTTP.abort(requestId).catch(() => undefined);
}

let unsubscribe: () => void = () => undefined;

export default defineComponent({
  name: 'App',
  components: {
    IonApp,
    IonContent,
    IonTitle,
    IonToolbar,
    IonGrid,
    IonRow,
    IonCol,
    IonHeader
  },
  data() {
    return {
      imageUrl: this.getImageUrl('approov'),
      message: 'Tap Hello to Start...',
      isLoading: false,
    };
  },

  created() {
      // UNCOMMENT IF USING APPROOV
      //HTTP.approovInitialize("<enter-your-config-string-here>");

      // UNCOMMENT IF USING APPROOV SECRETS PROTECTION
      //HTTP.approovAddSubstitutionHeader("Api-Key", "");
  },

  mounted() {
    unsubscribe = subscribe((state: any) => this.show(state));
  },

  beforeUnmount() {
    unsubscribe();
  },

  methods: {
    onHelloClick() {
      startRequest('hello', HELLO_URL, sendRequest, abortRequest);
    },

    onShapeClick() {
      startRequest('shape', SHAPE_URL, sendRequest, abortRequest);
    },

    getImageUrl(name: string): string {
      return `${imageBaseUrl}${name}.${imageExtension}`;
    },

    // Shows the request in flight or the last result
    show(state: any) {
      const outcome = state.outcome;
      this.isLoading = state.busy !== null;
      if (state.busy) {
        this.imageUrl = this.getImageUrl('approov');
        this.message = 'Fetching Data.....';
      } else if (outcome) {
        const images: { [graphic: string]: string } = {hello: 'hello', rejected: 'confused', offline: 'confused', idle: 'approov'};
        this.imageUrl = this.getImageUrl(images[outcome.graphic] || outcome.graphic);
        this.message = [outcome.pill, outcome.code, outcome.title, outcome.body, outcome.hint]
          .filter((part) => part).join(' · ');
      }
    },
  },
});
</script>
