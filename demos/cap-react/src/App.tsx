import { IonApp, setupIonicReact } from "@ionic/react";

/* Core CSS required for Ionic components to work properly */
import "@ionic/react/css/core.css";

/* Basic CSS for apps built with Ionic */
import "@ionic/react/css/normalize.css";
import "@ionic/react/css/structure.css";
import "@ionic/react/css/typography.css";

/* Optional CSS utils that can be commented out */
import "@ionic/react/css/padding.css";
import "@ionic/react/css/float-elements.css";
import "@ionic/react/css/text-alignment.css";
import "@ionic/react/css/text-transformation.css";
import "@ionic/react/css/flex-utils.css";
import "@ionic/react/css/display.css";

/* Theme variables */
import "./theme/variables.css";

/* The Shapes screen */
import "./shapes/tokens.css";
import "./shapes/shapes.css";
import { mountScreen } from "./shapes/screen.js";
import { Component, createRef } from "react";

// *** STEP 2: COMMENT OUT THE LINE BELOW ***
import { HTTP, HTTPResponse } from "@awesome-cordova-plugins/http";

// *** STEP 2: UNCOMMENT THE LINE BELOW TO SEND REQUESTS THROUGH APPROOV ***
//import { HTTP, HTTPResponse } from "@awesome-cordova-plugins/approov-advanced-http";

import React from "react";

setupIonicReact();

export class App extends Component<any> {
  private http = HTTP;
  readonly host = "https://shapes.approov.io";

  // STEP 7: change v1 to v3. STEP 8: change back to v1.
  readonly VERSION: string = 'v1';

  readonly HELLO_URL = `${this.host}/hello`;
  readonly SHAPE_URL = `${this.host}/${this.VERSION}/shapes`;

  // STEP 8: replace the API key with shapes_api_key_placeholder
  readonly API_KEY = `yXClypapWNHIifHUWmBIyPFAm`;

  // Sent on every request, so the Shapes API can count each quickstart
  readonly QUICKSTART_ID = "quickstart-ionic-advancedhttp/cap-react";

  constructor(props: any) {
    super(props);

    // *** STEP 5: UNCOMMENT THE LINE BELOW AND ADD YOUR CONFIG STRING ***
    //this.http.approovInitialize("<enter-your-config-string-here>");

    // *** STEP 8: UNCOMMENT THE LINE BELOW TO PROTECT THE API KEY ***
    //this.http.approovAddSubstitutionHeader("Api-Key", "");
  }

  // The screen is drawn in src/shapes, inside this element
  private shapesHost = createRef<HTMLDivElement>();
  private unmountScreen = () => {};

  componentDidMount() {
    // the screen calls sendRequest for each tap
    this.unmountScreen = mountScreen(this.shapesHost.current, {
      subtitle: "Ionic React · Advanced HTTP",
      helloUrl: this.HELLO_URL,
      shapesUrl: this.SHAPE_URL,
      send: this.sendRequest,
      abort: this.abortRequest,
    });
  }

  componentWillUnmount() {
    this.unmountScreen();
  }

  // Sends one GET request. done gets what the plugin passes to its success or
  // failure callback. Returns the plugin's request ID.
  sendRequest = (url: string, done: (response: HTTPResponse) => void): string => {
    return this.http.getSync(url, {}, this.requestHeaders(), done, done);
  };

  // Stops a request that timed out
  abortRequest = (requestId: string) => {
    this.http.abort(requestId).catch(() => {});
  };

  // The headers for both requests. Hello does not need the API key to pass, but
  // the API uses it to count the first step of the quickstart.
  requestHeaders(): { [name: string]: string } {
    return { "Api-Key": this.API_KEY, "X-Approov-Quickstart": this.QUICKSTART_ID };
  }

  render() {
    return (
      <IonApp>
        <div className="sa-host" ref={this.shapesHost} />
      </IonApp>
    );
  }
}

export default App;
