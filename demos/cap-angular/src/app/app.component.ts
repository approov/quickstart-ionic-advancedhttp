import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { startRequest, subscribe } from '../shapes/requests.js';

// COMMENT THE LINE BELOW IF USING APPROOV
import { HTTP, HTTPResponse } from '@awesome-cordova-plugins/http/ngx';

// UNCOMMENT THE LINE BELOW IF USING APPROOV
//import { HTTP, HTTPResponse } from '@awesome-cordova-plugins/approov-advanced-http/ngx';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
})
export class AppComponent implements OnInit, OnDestroy {
  private http: HTTP = new HTTP();
  readonly imageBaseUrl = 'assets/';
  readonly imageExtension = 'png';
  readonly host = 'https://shapes.approov.io';

  // CHANGE TO v3 FOR APPROOV WITH API PROTECTION; USE v1 FOR APPROOV WITH SECRETS PROTECTION
  readonly VERSION: string = 'v1'; 

  readonly HELLO_URL = `${this.host}/hello`;
  readonly SHAPE_URL = `${this.host}/${this.VERSION}/shapes`;

  // COMMENT IF USING APPROOV WITH SECRETS PROTECTION
  readonly API_KEY = `yXClypapWNHIifHUWmBIyPFAm`;

  // UNCOMMENT IF USING APPROOV WITH SECRETS PROTECTION
  //readonly API_KEY = `shapes_api_key_placeholder`;

  // Sent on every request, so the Shapes API can count each quickstart
  readonly QUICKSTART_ID = 'quickstart-ionic-advancedhttp/cap-angular';

  message = 'Tap Hello to Start...';
  imageUrl = this.getImageUrl('approov');
  isLoading = false;
  private unsubscribe = () => {};

  constructor(private changes: ChangeDetectorRef) {}

  ngOnInit(): void {
    // UNCOMMENT IF USING APPROOV
    //this.http.approovInitialize("<enter-your-config-string-here>");

    // UNCOMMENT IF USING APPROOV SECRETS PROTECTION
    //this.http.approovAddSubstitutionHeader("Api-Key", "");

    this.unsubscribe = subscribe((state: any) => this.show(state));
  }

  ngOnDestroy(): void {
    this.unsubscribe();
  }

  onHelloClick() {
    startRequest('hello', this.HELLO_URL, this.sendRequest, this.abortRequest);
  }

  onShapeClick() {
    startRequest('shape', this.SHAPE_URL, this.sendRequest, this.abortRequest);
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
    return {'Api-Key': this.API_KEY, 'X-Approov-Quickstart': this.QUICKSTART_ID};
  }

  getImageUrl(name: string): string {
    return `${this.imageBaseUrl}${name}.${this.imageExtension}`;
  }

  // Shows the request in flight or the last result
  private show(state: any) {
    this.isLoading = state.busy !== null;
    const outcome = state.outcome;
    if (state.busy) {
      this.imageUrl = this.getImageUrl('approov');
      this.message = 'Fetching Data.....';
    } else if (outcome) {
      const images: { [graphic: string]: string } = {hello: 'hello', rejected: 'confused', offline: 'confused', idle: 'approov'};
      this.imageUrl = this.getImageUrl(images[outcome.graphic] || outcome.graphic);
      this.message = [outcome.pill, outcome.code, outcome.title, outcome.body, outcome.hint]
        .filter((part) => part).join(' · ');
    }
    this.changes.detectChanges();
  }
}
