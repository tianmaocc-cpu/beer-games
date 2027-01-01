import { Link } from "react-router-dom";
import type { GameId } from "@shared/constants";
import { DICE_VARIANT_LABELS } from "@shared/dice-variants";
import DiceCountPicker from "../components/DiceCountPicker.tsx";
import DiceVariantPicker from "../components/DiceVariantPicker.tsx";
import GamePicker from "../components/GamePicker.tsx";
import InvitePanel from "../components/InvitePanel.tsx";
import PlayerList from "../components/PlayerList.tsx";
import PrimaryButton from "../components/PrimaryButton.tsx";
import RulesSheet from "../components/RulesSheet.tsx";
import SafetyNote from "../components/SafetyNote.tsx";
import Shell from "../components/Shell.tsx";
import { useRoom } from "./RoomSession.tsx";

export default function LobbyPage() {
  const { room, seatId, isHost, send, error } = useRoom();
  const canStart = room.players.length >= room.minPlayersToStart;

  return (
    <Shell>
      <header className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs tracking-[0.25em] text-tavern-gold">大厅</p>
          <h1 className="text-xl font-bold">酒局小游戏</h1>
        </div>
        <Link to="/" className="min-h-12 px-2 text-sm text-tavern-foam/60">
          首页
        </Link>
      </header>

      <div className="space-y-4 pb-8">
        <InvitePanel code={room.code} />
        <PlayerList players={room.players} maxPlayers={room.maxPlayers} selfId={seatId} />
        <GamePicker
          selected={room.gameId}
          isHost={isHost}
          onSelect={(gameId: GameId) => send({ type: "selectGame", gameId })}
        />
        {room.gameId === "dice" ? (
          <DiceVariantPicker
            selected={room.config.diceVariant}
            isHost={isHost}
            onSelect={(variant) => send({ type: "setDiceVariant", variant })}
          />
        ) : null}
        {room.gameId === "dice" && room.config.diceVariant === "compare" ? (
          <DiceCountPicker
            count={room.config.diceCount}
            isHost={isHost}
            onChange={(count) => send({ type: "setDiceCount", count })}
          />
        ) : null}

        {isHost ? (
          <PrimaryButton disabled={!canStart} onClick={() => send({ type: "start" })}>
            {canStart
              ? room.gameId === "dice"
                ? `开始${DICE_VARIANT_LABELS[room.config.diceVariant]}`
                : room.gameId === "cards"
                  ? "开始抽牌"
                  : "开始挖雷"
              : `再等 ${room.minPlayersToStart - room.players.length} 人`}
          </PrimaryButton>
        ) : (
          <p className="rounded-2xl bg-tavern-wood px-4 py-3 text-center text-sm text-tavern-foam/70">
            等房主开局。规则可以先看看。
          </p>
        )}

        <RulesSheet gameId={room.gameId} />
        {error ? <p className="text-sm text-tavern-amber">{error}</p> : null}
        <SafetyNote compact />
      </div>
    </Shell>
  );
}
