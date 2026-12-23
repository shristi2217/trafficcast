"use client";

import { useEffect, useMemo, useState } from "react";


type Route = {
  id: string;
  origin: string;
  destination: string;
  distance_km: number;
};


type Option = {
  departure_time: string;
  estimated_minutes: number;
  estimated_arrival: string;
  meets_deadline: boolean;
};


type Prediction = {
  route: Route;
  requested_arrival: string;
  recommended_departure: string | null;
  recommended_travel_minutes: number | null;
  buffer_minutes: number;
  options: Option[];
  data_mode: string;
  note: string;
};


const API =
  process.env.NEXT_PUBLIC_API_URL ??
  "http://127.0.0.1:8001";


function formatTime(value: string | null) {

  if (!value) {
    return "No safe departure found";
  }

  return new Date(value).toLocaleTimeString(
    [],
    {
      hour: "2-digit",
      minute: "2-digit"
    }
  );
}


export default function Home() {

  const [routes, setRoutes] = useState<Route[]>([]);

  const [routeId, setRouteId] = useState("");

  const [arrival, setArrival] = useState("08:00");

  const [date, setDate] = useState(() => {

    const d = new Date();

    d.setDate(d.getDate() + 1);

    const year = d.getFullYear();

    const month = String(
      d.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      d.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  });

  const [buffer, setBuffer] = useState(10);

  const [result, setResult] =
    useState<Prediction | null>(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");


  // Load available routes from our backend.

  useEffect(() => {

    fetch(`${API}/routes`)

      .then(response => {

        if (!response.ok) {
          throw new Error(
            "Could not load routes. Is the backend running?"
          );
        }

        return response.json();
      })

      .then((data: Route[]) => {

        setRoutes(data);

        if (data.length > 0) {
          setRouteId(data[0].id);
        }
      })

      .catch((error: Error) => {
        setError(error.message);
      });

  }, []);


  const selectedRoute = useMemo(
    () => routes.find(
      route => route.id === routeId
    ),
    [routes, routeId]
  );


  // Request a departure recommendation.

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setLoading(true);

    setError("");

    setResult(null);

    try {

      const localDateTime = new Date(
        `${date}T${arrival}:00`
      );

      const response = await fetch(
        `${API}/predict`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            route_id: routeId,
            arrival_time: localDateTime.toISOString(),
            step_minutes: 5,
            buffer_minutes: buffer
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ?? "Prediction request failed."
        );
      }

      setResult(data);

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );

    } finally {

      setLoading(false);
    }
  }


  return (

    <main className="mx-auto min-h-screen max-w-6xl px-6 py-10 md:px-10">

      <header className="mb-16 flex items-center justify-between">

        <div className="text-xl font-bold tracking-tight">
          TRAFFIC
          <span className="text-cyan-400">
            CAST
          </span>
        </div>

        <div className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-400">
          MUMBAI · BETA
        </div>

      </header>


      <section className="grid gap-12 lg:grid-cols-[1.05fr_.95fr]">

        <div>

          <p className="mb-4 text-sm font-semibold uppercase tracking-[.25em] text-cyan-400">
            Predict tomorrow's traffic, today.
          </p>

          <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-tight md:text-6xl">
            Be there on time.

            <span className="text-slate-500">
              {" "}Know when to leave.
            </span>
          </h1>

          <p className="mt-6 max-w-lg leading-7 text-slate-400">
            Tell TrafficCast when you need to arrive.
            We'll compare departure windows and find
            the latest estimated time you can leave.
          </p>


          <form
            onSubmit={handleSubmit}
            className="mt-10 space-y-5 rounded-2xl border border-white/10 bg-white/[.035] p-6"
          >

            <div>

              <label className="mb-2 block text-sm text-slate-300">
                Route
              </label>

              <select
                value={routeId}
                onChange={event =>
                  setRouteId(event.target.value)
                }
                required
                className="w-full rounded-xl border border-white/10 bg-[#111925] px-4 py-3 outline-none focus:border-cyan-400"
              >

                {routes.map(route => (

                  <option
                    key={route.id}
                    value={route.id}
                  >
                    {route.origin} → {route.destination}
                  </option>

                ))}

              </select>

              {selectedRoute && (

                <p className="mt-2 text-xs text-slate-500">
                  {selectedRoute.distance_km} km · demo route
                </p>

              )}

            </div>


            <div className="grid gap-4 sm:grid-cols-2">

              <div>

                <label className="mb-2 block text-sm text-slate-300">
                  Date
                </label>

                <input
                  type="date"
                  value={date}
                  onChange={event =>
                    setDate(event.target.value)
                  }
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#111925] px-4 py-3"
                />

              </div>


              <div>

                <label className="mb-2 block text-sm text-slate-300">
                  I need to arrive by
                </label>

                <input
                  type="time"
                  value={arrival}
                  onChange={event =>
                    setArrival(event.target.value)
                  }
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#111925] px-4 py-3"
                />

              </div>

            </div>


            <div>

              <div className="mb-2 flex justify-between text-sm">

                <label
                  htmlFor="buffer"
                  className="text-slate-300"
                >
                  Extra safety buffer
                </label>

                <span className="text-cyan-300">
                  {buffer} min
                </span>

              </div>

              <input
                id="buffer"
                type="range"
                min="0"
                max="30"
                step="5"
                value={buffer}
                onChange={event =>
                  setBuffer(Number(event.target.value))
                }
                className="w-full accent-cyan-400"
              />

            </div>


            <button
              type="submit"
              disabled={loading || !routeId}
              className="w-full rounded-xl bg-cyan-400 px-5 py-4 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
            >

              {loading
                ? "Calculating..."
                : "Find my departure time"
              }

            </button>


            {error && (

              <p className="text-sm text-rose-300">
                {error}
              </p>

            )}

          </form>

        </div>


        <aside className="flex min-h-[480px] flex-col justify-between rounded-3xl border border-white/10 bg-gradient-to-br from-[#142536] to-[#10151f] p-7 md:p-9">

          <div>

            <p className="text-xs font-semibold uppercase tracking-[.22em] text-slate-400">
              Your commute outlook
            </p>


            {result ? (

              <>

                <p className="mt-12 text-sm text-slate-400">
                  Recommended departure
                </p>

                <p className="mt-2 text-6xl font-semibold tracking-tight text-cyan-300">
                  {formatTime(result.recommended_departure)}
                </p>

                <p className="mt-4 text-slate-300">

                  {result.recommended_travel_minutes === null

                    ? "No suitable departure found in the four-hour search window."

                    : `Estimated journey: ${result.recommended_travel_minutes} minutes · including ${result.buffer_minutes} min buffer`
                  }

                </p>


                <div className="mt-10 border-t border-white/10 pt-6">

                  <p className="mb-3 text-sm text-slate-400">
                    Departure-time comparison
                  </p>

                  <div className="max-h-56 space-y-2 overflow-auto pr-2">

                    {result.options
                      .filter((_, index) => index % 3 === 0)
                      .map(option => (

                        <div
                          key={option.departure_time}
                          className="flex items-center justify-between rounded-lg bg-black/20 px-3 py-2 text-sm"
                        >

                          <span>
                            {formatTime(option.departure_time)}
                          </span>

                          <span className="text-slate-400">
                            {option.estimated_minutes} min
                          </span>

                          <span
                            className={
                              option.meets_deadline
                                ? "text-emerald-300"
                                : "text-slate-500"
                            }
                          >
                            {option.meets_deadline
                              ? "On time"
                              : "Late"
                            }
                          </span>

                        </div>

                      ))}

                  </div>

                </div>

              </>

            ) : (

              <div className="mt-20">

                <div className="mb-6 text-7xl text-cyan-300/80">
                  ↗
                </div>

                <h2 className="text-3xl font-medium">
                  Your next commute, planned.
                </h2>

                <p className="mt-4 max-w-sm leading-7 text-slate-400">
                  Choose a route and arrival time.
                  Your recommendation will appear here.
                </p>

              </div>

            )}

          </div>


          <p className="mt-8 border-t border-white/10 pt-5 text-xs leading-5 text-amber-200/80">
            Prototype notice:{" "}
            {result?.note ??
              "Demo estimates only. Synthetic data is used until a real traffic data source is connected."
            }
          </p>

        </aside>

      </section>


      <footer className="mt-20 border-t border-white/10 pt-6 text-xs text-slate-600">
        TRAFFICCAST · EARLY PROTOTYPE · NOT FOR REAL-WORLD COMMUTE RELIANCE
      </footer>

    </main>
  );
}