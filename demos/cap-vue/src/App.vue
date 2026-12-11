<template>
  <ion-app>
    <div class="sa-host" ref="shapesHost"></div>
  </ion-app>
</template>

<script lang="ts">
import { IonApp } from '@ionic/vue';
import {defineComponent} from 'vue';
import { mountScreen } from './shapes/screen.js';

// *** STEP 2: COMMENT OUT THE LINE BELOW ***
import { HTTP, HTTPResponse } from '@awesome-cordova-plugins/http';

// *** STEP 2: UNCOMMENT THE LINE BELOW TO SEND REQUESTS THROUGH APPROOV ***
//import { HTTP, HTTPResponse } from '@awesome-cordova-plugins/approov-advanced-http';

const HOST = 'https://shapes.approov.io';

// STEP 7: change v1 to v3. STEP 8: change back to v1.
const VERSION = 'v1' as string;

const HELLO_URL = `${HOST}/hello`;
const SHAPE_URL = `${HOST}/${VERSION}/shapes`;

// STEP 8: replace the API key with shapes_api_key_placeholder
const API_KEY = `yXClypapWNHIifHUWmBIyPFAm`;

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

let unmountScreen: () => void = () => undefined;

export default defineComponent({
  name: 'App',
  components: {
    IonApp
  },

  created() {
      // *** STEP 5: UNCOMMENT THE LINE BELOW AND ADD YOUR CONFIG STRING ***
      //HTTP.approovInitialize("<enter-your-config-string-here>");

      // *** STEP 8: UNCOMMENT THE LINE BELOW TO PROTECT THE API KEY ***
      //HTTP.approovAddSubstitutionHeader("Api-Key", "");
  },

  mounted() {
    // the screen is drawn in src/shapes, inside the shapesHost element. It
    // calls sendRequest for each tap.
    unmountScreen = mountScreen(this.$refs.shapesHost as HTMLElement, {
      subtitle: 'Ionic Vue · Advanced HTTP',
      helloUrl: HELLO_URL,
      shapesUrl: SHAPE_URL,
      send: sendRequest,
      abort: abortRequest,
    });
  },

  beforeUnmount() {
    unmountScreen();
  },
});
</script>
