import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { mountScreen } from '../shapes/screen.js';

// COMMENT THE LINE BELOW IF USING APPROOV
import { HTTP, HTTPResponse } from '@awesome-cordova-plugins/http/ngx';

// UNCOMMENT THE LINE BELOW IF USING APPROOV
//import { HTTP, HTTPResponse } from '@awesome-cordova-plugins/approov-advanced-http/ngx';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
})
export class AppComponent implements OnInit, AfterViewInit, OnDestroy {
  private http: HTTP = new HTTP();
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

  // The screen is drawn in src/shapes, inside this element
  @ViewChild('shapesHost') shapesHost!: ElementRef<HTMLElement>;
  private unmountScreen = () => {};

  ngOnInit(): void {
    // UNCOMMENT IF USING APPROOV
    //this.http.approovInitialize("<enter-your-config-string-here>");

    // UNCOMMENT IF USING APPROOV SECRETS PROTECTION
    //this.http.approovAddSubstitutionHeader("Api-Key", "");
  }

  ngAfterViewInit(): void {
    // the screen calls sendRequest for each tap
    this.unmountScreen = mountScreen(this.shapesHost.nativeElement, {
      subtitle: 'Ionic Angular · Advanced HTTP',
      helloUrl: this.HELLO_URL,
      shapesUrl: this.SHAPE_URL,
      send: this.sendRequest,
      abort: this.abortRequest,
    });
  }

  ngOnDestroy(): void {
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
    return {'Api-Key': this.API_KEY, 'X-Approov-Quickstart': this.QUICKSTART_ID};
  }
}
