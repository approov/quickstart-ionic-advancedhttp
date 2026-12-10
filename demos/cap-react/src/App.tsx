import {
  IonApp,
  IonToolbar,
  IonTitle,
  IonContent,
  IonGrid,
  IonRow,
  IonCol,
  IonImg,
  IonSpinner,
  IonButton,
  IonHeader,
  setupIonicReact,
} from "@ionic/react";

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
import { Component } from "react";

// COMMENT WHEN USING APPROOV
import { HTTP, HTTPResponse } from "@awesome-cordova-plugins/http";

// UNCOMMENT WHEN USING APPROOV
//import { HTTP, HTTPResponse } from "@awesome-cordova-plugins/approov-advanced-http";

import React from "react";
import { startRequest, subscribe } from "./shapes/requests.js";

interface AppState {
  message: string;
  imageUrl: string;
  isLoading: boolean;
}

setupIonicReact();

export class App extends Component<any, AppState> {
  private http = HTTP;
  readonly host = "https://shapes.approov.io";
  readonly imageBaseUrl = "./assets/";
  readonly imageExtension = "png";

  // CHANGE TO v3 FOR APPROOV WITH API PROTECTION; USE v1 FOR APPROOV WITH SECRETS PROTECTION
  readonly VERSION: string = 'v1'; 

  readonly HELLO_URL = `${this.host}/hello`;
  readonly SHAPE_URL = `${this.host}/${this.VERSION}/shapes`;

  // COMMENT IF USING APPOROV WITH SECRETS PROTECTION
  readonly API_KEY = `yXClypapWNHIifHUWmBIyPFAm`;

  // UNCOMMENT IF USING APPOROV WITH SECRETS PROTECTION
  //readonly API_KEY = `shapes_api_key_placeholder`;

  // Sent on every request, so the Shapes API can count each quickstart
  readonly QUICKSTART_ID = "quickstart-ionic-advancedhttp/cap-react";

  constructor(props: any) {
    super(props);

    // UNCOMMENT IF USING APPROOV
    //this.http.approovInitialize("<enter-your-config-string-here>");

    // UNCOMMENT IF USING APPROOV SECRETS PROTECTION
    //this.http.approovAddSubstitutionHeader("Api-Key", "");

    this.state = {
      message: "Tap Hello to Start...",
      isLoading: false,
      imageUrl: this.getImageUrl("approov"),
    };
  }

  private unsubscribe = () => {};

  componentDidMount() {
    this.unsubscribe = subscribe((state: any) => this.show(state));
  }

  componentWillUnmount() {
    this.unsubscribe();
  }

  onHelloClick() {
    startRequest("hello", this.HELLO_URL, this.sendRequest, this.abortRequest);
  }

  onShapeClick() {
    startRequest("shape", this.SHAPE_URL, this.sendRequest, this.abortRequest);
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

  getImageUrl(name: string): string {
    return `${this.imageBaseUrl}${name}.${this.imageExtension}`;
  }

  // Shows the request in flight or the last result
  private show(state: any) {
    const outcome = state.outcome;
    if (state.busy) {
      this.setState({ isLoading: true, imageUrl: this.getImageUrl("approov"), message: "Fetching Data....." });
    } else if (outcome) {
      const images: { [graphic: string]: string } = { hello: "hello", rejected: "confused", offline: "confused", idle: "approov" };
      this.setState({
        isLoading: false,
        imageUrl: this.getImageUrl(images[outcome.graphic] || outcome.graphic),
        message: [outcome.pill, outcome.code, outcome.title, outcome.body, outcome.hint]
          .filter((part) => part).join(" · "),
      });
    }
  }

  render() {
    return (
      <IonApp>
        <IonHeader>
          <IonToolbar>
            <IonTitle className="ion-text-center">Approov React</IonTitle>
          </IonToolbar>
        </IonHeader>

        <IonContent>
          <IonGrid className="ion-align-items-stretch">
            <IonRow className="ion-justify-content-center ion-align-items-center container">
              <div className="ion-text-center">
                <img className="image" src={this.state.imageUrl} />
                {this.state.isLoading && <IonSpinner name="crescent" />}
                <p>{this.state.message}</p>
              </div>
            </IonRow>
            <IonRow>
              <IonCol>
                <div className="button__container">
                  <IonButton
                    className="button__container--hello"
                    onClick={this.onHelloClick.bind(this)}
                  >
                    Hello
                  </IonButton>
                  <IonButton
                    className="button__container--shape"
                    onClick={this.onShapeClick.bind(this)}
                  >
                    Shape
                  </IonButton>
                </div>
              </IonCol>
            </IonRow>
          </IonGrid>
        </IonContent>
      </IonApp>
    );
  }
}

export default App;
