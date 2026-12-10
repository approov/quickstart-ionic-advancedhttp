# Shapes Example

This quickstart is written specifically for Android and iOS apps that are implemented in [Ionic Capacitor](https://capacitorjs.com/) using the [`Cordova Advanced HTTP networking plugin`](https://www.npmjs.com/package/cordova-plugin-advanced-http), accessed via the [`HTTP plugin`](https://ionicframework.com/docs/native/http). This quickstart provides a detailed step-by-step example of integrating Approov into an app using a simple `Shapes` example that shows a geometric shape based on a request to an API backend that can be protected with Approov.

## WHAT YOU WILL NEED
* Access to a trial or paid Approov account
* [Android Studio](https://developer.android.com/studio) installed (version 2026.2 is used in this guide; the apps use Android Gradle Plugin 8.13, which needs Narwhal 3 Feature Drop 2025.1.3 or later, and JDK 21) if you will build the Android app. See information about [Android Development](https://ionicframework.com/docs/developing/android) for installation instructions. Note that the `ANDROID_HOME` value must be properly defined to allow building.
* [Xcode](https://developer.apple.com/xcode/) installed (version 27.2 is used in this guide) to build iOS version of application. See information about [iOS Development](https://ionicframework.com/docs/developing/ios) for installation instructions.
* [Cocoapods](https://cocoapods.org) installed to support iOS building (1.16.2 used in this guide)
* [NodeJS](https://nodejs.org/en/) v22+ installed in the system (26.13.1 used in this guide)
* [Ionic CLI](https://ionicframework.com/docs/intro/cli) installed in the system (note you may need to use `sudo` when using npm to install the Ionic CLI globally). Version 7.2.1 is used in this guide.
* The `approov` command line tool [installed](https://approov.io/docs/latest/approov-installation/) with access to your account
* An iOS device or simulator if you are using the iOS platform
* An Android device or emulator if you are using the Android platform
* The content of this repo

## RUNNING THE SHAPES APP WITHOUT APPROOV

A number of different variants of the shapes app are provided, namely `cap-angular`, `cap-react` and `cap-vue`, showing the use of different app flavours. They use Capacitor 8, so they run on iOS 15 or later and Android 7.0 (API level 24) or later. This run through will use `cap-angular`, but it is possible to go through the steps using any of these different variants. Just be aware that the filenames and location of Approov specific commented out code may be different for the other variants.

Firstly, clone this repo and do the following to install dependencies in `cap-angular`:

```
cd demos/cap-angular
npm install
```

You can then run on either Android or iOS as follows:

### Android

If you wish to run on a physical Android device then connect it to your host platform over USB. See [Run apps on a hardware device](https://developer.android.com/studio/run/device) for full instructions. Use `adb devices` to verify that this device is connected and no other device or emulator is running.

Firstly you need to prepare the Android build with:

```
ionic cap sync android
```

and then you can run the app on your device or emulator with:

```
ionic cap run android
```

### iOS

Firstly you need to prepare the iOS build with:

```
ionic cap sync ios
```

and then you can run the app on your device or simulator with:

```
ionic cap run ios
```

Note that if running on a device, you may need to update the project with signing information. You can force Ionic to open the Xcode project by executing `ionic cap build ios`. Note if you are unable to get the app to work on a physical device (as there are some issues with live reload for some Node versions) then please try using a simulator

The iOS `Podfile` of each app sets two compiler flags for the Cordova plugin pods. Xcode 27 rejects the advanced HTTP plugin's direct include of `netinet6/in6.h`, and these flags let it build without changing the plugin.

Note that if you see the message `Error: Invalid checksum received from debugserver` when trying to run on a physical device then this may be because the developer certificate is not trusted on the device. To solve this issue on the device, go to `Settings > General > Profiles or Settings > General > Device Management` on the device, depending on the device type and the iOS version, and trust the developer and allow the apps to be run.

### Android and iOS

You should see the Shapes app running. This is a plain Ionic app and Approov is not installed at this stage.

<p>
    <img src="readme-images/app-start.png" width="256" title="Home Screen">
</p>

Under the title, the protection meter shows which checks the shapes request faces. It reads them from the endpoint the app calls, so it changes as you follow this guide. At this stage only the API key is checked.

There are two buttons on the app. Pressing `Say hello` will call the `shapes.approov.io` server's unprotected connectivity check endpoint `/hello`, and this should succeed:

<p>
    <img src="readme-images/hello.png" width="256" title="Hello Screen">
</p>

The `Get shape` button requests a random shape from the API key protected `/v1/shapes` endpoint. This should succeed and you should see a successful shapes call with this (or another shape):

<p>
    <img src="readme-images/shape.png" width="256" title="Shape Screen">
</p>

The card under the shape shows the status code, the server's message and the start of the request ID. When the API rejects a request, the card shows its reason and a "What to check" hint. The copy button copies the full request ID. The app also logs one line per request, for example `Shapes GET /v1/shapes 200 - 7b508a07-4c71-4c1b-b6ae-4b95efb78ec1`. Look for `Shapes GET` in the `logcat` output on Android, or in the Xcode console on iOS. Each request gives up after 15 seconds.

Every request also sends an `X-Approov-Quickstart` header, for example `quickstart-ionic-advancedhttp/cap-angular`, so the Shapes API can count which quickstart called it.

The code that draws the screen is in `src/shapes`, and is the same in each app. The Approov steps of this guide only change `src/app/app.component.ts` (or `src/App.tsx` and `src/App.vue` in the other apps).

This endpoint is protected with an API key that is built into the code, and therefore can be easily extracted from the app. The subsequent steps of this guide show you how to provide better protection, either using an Approov Token or by migrating the API key to become an Approov managed secret.

## ADD THE APPROOV PLUGIN

In a shell terminal in the `demos/cap-angular` directory, type the following command to first uninstall the non-Approov plugins:

```
npm uninstall @awesome-cordova-plugins/http 
npm uninstall cordova-plugin-advanced-http
```

Next add the Approov capable version of the advanced HTTP plugin and its `@awesome-cordova-plugins` wrapper:

```
npm install @approov/cordova-plugin-advanced-http
npm install @awesome-cordova-plugins/approov-advanced-http
```

This guide was tested with `@approov/cordova-plugin-advanced-http` 3.2.2 and `@awesome-cordova-plugins/approov-advanced-http` 9.7.0. If you use `cap-react`, install version 8.1.0 of the wrapper instead, as the app does for the standard wrapper: `npm install @awesome-cordova-plugins/approov-advanced-http@8.1.0`. Version 9 is an ES module package that the React app's build cannot load.

## ENSURE THE SHAPES API IS ADDED

In order for Approov tokens to be generated or secrets managed for the shapes endpoint, it is necessary to inform Approov about it. Execute the following command:

```
approov api -add shapes.approov.io
```

Note that any Approov tokens for this domain will be automatically signed with the specific secret for this domain, rather than the normal one for your account.

## MODIFY THE APP TO USE APPROOV

Uncomment the marked lines in the `src/app/app.component.ts` file:

```Typescript
import { HTTP, HTTPResponse } from '@awesome-cordova-plugins/approov-advanced-http/ngx';
```
Remember to comment out the previous `import`. Next uncomment the following:

```Typescript
this.http.approovInitialize("<enter-your-config-string-here>");
```

The Approov SDK needs a configuration string to identify the account associated with the app. It will have been provided in the Approov onboarding email (it will be something like `#123456#K/XPlLtfcwnWkzv99Wj5VmAxo4CrU267J1KlQyoz8Qo=`). Copy this to replace the text `<enter-your-config-string-here>`.

You should also change the Shapes endpoint the app is using by changing the marked line:

```Typescript
readonly VERSION: string = 'v3'; 
```

The protection meter now shows two checks: the API key and Approov.

## ADD YOUR SIGNING CERTIFICATE TO APPROOV
You should add the signing certificate used to sign apps so that Approov can recognize your app as being official.

### Android
Add the local certificate used to sign apps in Android Studio. The following assumes it is in PKCS12 format:

```
approov appsigncert -add ~/.android/debug.keystore -storePassword android -autoReg
```

See [Android App Signing Certificates](https://approov.io/docs/latest/approov-usage-documentation/#android-app-signing-certificates) if your keystore format is not recognized or if you have any issues adding the certificate.

### iOS
These are available in your Apple development account portal. Go to the initial screen showing program resources:

![Apple Program Resources](readme-images/program-resources.png)

Click on `Certificates` and you will be presented with the full list of development and distribution certificates for the account. Click on the certificate being used to sign applications from your particular Xcode installation and you will be presented with the following dialog:

![Download Certificate](readme-images/download-cert.png)

Now click on the `Download` button and a file with a `.cer` extension is downloaded, e.g. `development.cer`. Add it to Approov with:

```
approov appsigncert -add development.cer -autoReg
```

If it is not possible to download the correct certificate from the portal then it is also possible to [add app signing certificates from the app](https://approov.io/docs/latest/approov-usage-documentation/#adding-apple-app-signing-certificates-from-app).

Apps built to run on the iOS simulator are not code signed and thus auto-registration does not work for them. In this case you can consider [forcing a device ID to pass](https://approov.io/docs/latest/approov-usage-documentation/#forcing-a-device-id-to-pass) to get a valid attestation.

## SHAPES APP WITH APPROOV API PROTECTION

Run the app again with either `ionic cap run android` or `ionic cap run ios`. Now press the `Get shape` button. You should now see this (or another shape):

<p>
    <img src="readme-images/shape-approoved.png" width="256" title="Shape Approoved Screen">
</p>

This means that the app is obtaining a validly signed Approov token to present to the shapes endpoint.

If the app does not present a valid token, the card shows the API's reason instead, for example `token_missing` with a hint on what to check, and the request ID to send to Approov support.

> **NOTE:** Running the app on an Android emulator or iOS simulator will not provide valid Approov tokens. You will need to ensure it always passes on your the device (see below).

## WHAT IF I DON'T GET SHAPES

If you don't get a valid shape then there are some things you can try. Remember this may be because the device you are using has some characteristics that cause rejection for the currently set [Security Policy](https://approov.io/docs/latest/approov-usage-documentation/#security-policies) on your account:

* Ensure that the version of the app you are running is signed with the correct certificate.
* On Android, look at the [`logcat`](https://developer.android.com/studio/command-line/logcat) output from the device. You can see the specific Approov output using `adb logcat | grep ApproovService`. This will show lines including the loggable form of any tokens obtained by the app. You can easily [check](https://approov.io/docs/latest/approov-usage-documentation/#loggable-tokens) the validity and find out any reason for a failure.
* On iOS, look at the console output from the device using the [Console](https://support.apple.com/en-gb/guide/console/welcome/mac) app from MacOS. This provides console output for a connected simulator or physical device. Select the device and search for `ApproovService` to obtain specific logging related to Approov. This will show lines including the loggable form of any tokens obtained by the app. You can easily [check](https://approov.io/docs/latest/approov-usage-documentation/#loggable-tokens) the validity and find out any reason for a failure.
* Use `approov metrics` to see [Live Metrics](https://approov.io/docs/latest/approov-usage-documentation/#metrics-graphs) of the cause of failure.
* You can use a debugger or emulator/simulator and get valid Approov tokens on a specific device by ensuring you are [forcing a device ID to pass](https://approov.io/docs/latest/approov-usage-documentation/#forcing-a-device-id-to-pass). As a shortcut, you can use the `latest` as discussed so that the `device ID` doesn't need to be extracted from the logs or an Approov token.
* Also, you can use a debugger or Android emulator and get valid Approov tokens on any device if you [mark the signing certificate as being for development](https://approov.io/docs/latest/approov-usage-documentation/#development-app-signing-certificates).

## SHAPES APP WITH SECRETS PROTECTION

This section provides an illustration of an alternative option for Approov protection if you are not able to modify the backend to add an Approov Token check.

Firstly, revert any previous change to `VERSION` in `src/app/app.component.ts` so that it is:

```Typescript
readonly VERSION: string = 'v1'; 
```

The `API_KEY` should also be changed to be defined as `shapes_api_key_placeholder` by uncommenting the appropriate code. This removes the actual API key out of the code.

We need to inform Approov that it needs to substitute the placeholder value for the real API key on the `Api-Key` header. Find this line within the file and uncomment it:

```Typescript
this.http.approovAddSubstitutionHeader("Api-Key", "");
```

You must inform Approov that it should map `shapes_api_key_placeholder` to `yXClypapWNHIifHUWmBIyPFAm` (the actual API key) in requests as follows:

```
approov secstrings -addKey shapes_api_key_placeholder -predefinedValue yXClypapWNHIifHUWmBIyPFAm
```

> Note that this command requires an [admin role](https://approov.io/docs/latest/approov-usage-documentation/#account-access-roles).

Run the app again and press the `Get shape` button. You should now see this (or another shape):

<p>
    <img src="readme-images/shape.png" width="256" title="Shape Screen">
</p>

This means that the app is able to access the API key, even though it is no longer embedded in the app code, and provide it to the shapes request.
